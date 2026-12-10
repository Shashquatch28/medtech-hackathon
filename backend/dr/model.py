"""EfficientNet-B0 with a binary-referable head and a 5-class severity head."""

from pathlib import Path

import numpy as np
import torch
from torch import nn
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0

FEATURE_DIM = 1280


class DRNet(nn.Module):
    def __init__(self, pretrained: bool = False, dropout: float = 0.3):
        super().__init__()
        weights = EfficientNet_B0_Weights.IMAGENET1K_V1 if pretrained else None
        self.features = efficientnet_b0(weights=weights).features
        self.pool = nn.AdaptiveAvgPool2d(1)
        self.dropout = nn.Dropout(dropout)
        self.binary_head = nn.Linear(FEATURE_DIM, 1)
        self.severity_head = nn.Linear(FEATURE_DIM, 5)

    def heads(self, pooled: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        dropped = self.dropout(pooled)
        return self.binary_head(dropped).squeeze(-1), self.severity_head(dropped)

    def forward(self, x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        return self.heads(self.pool(self.features(x)).flatten(1))


def pick_device(preferred: str | None = None) -> torch.device:
    if preferred:
        return torch.device(preferred)
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch, "xpu") and torch.xpu.is_available():
        return torch.device("xpu")
    return torch.device("cpu")


@torch.no_grad()
def mc_dropout(model: DRNet, batch: torch.Tensor, passes: int = 25) -> tuple[np.ndarray, np.ndarray]:
    """Monte-Carlo dropout over the classification heads.

    Returns raw binary logits (passes, batch) and mean severity probabilities
    (batch, 5). The backbone runs once; only the head dropout is stochastic, so
    this measures uncertainty in the decision layer, not in the features.
    """
    model.eval()
    pooled = model.pool(model.features(batch)).flatten(1)
    model.dropout.train()
    try:
        repeated = pooled.repeat(passes, 1)
        binary, severity = model.heads(repeated)
    finally:
        model.dropout.eval()
    binary = binary.reshape(passes, -1).float()
    severity = severity.reshape(passes, -1, 5).float().softmax(-1).mean(0)
    return binary.cpu().numpy(), severity.cpu().numpy()


def save_checkpoint(path: Path, model: DRNet, meta: dict) -> None:
    """`meta` must hold only plain Python values so it loads with weights_only=True."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    state = {k: v.detach().cpu() for k, v in model.state_dict().items()}
    torch.save({"state_dict": state, "meta": meta}, path)


def load_checkpoint(path: Path, device: torch.device) -> tuple[DRNet, dict]:
    checkpoint = torch.load(path, map_location="cpu", weights_only=True)
    model = DRNet(pretrained=False)
    model.load_state_dict(checkpoint["state_dict"])
    return model.to(device).eval(), checkpoint["meta"]
