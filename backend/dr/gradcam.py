"""Grad-CAM++ on the last convolutional block (feature 2)."""

import numpy as np
import torch

from .model import DRNet


def grad_cam_pp(model: DRNet, image: torch.Tensor) -> np.ndarray:
    """Heatmap in [0, 1] for the referable logit. `image` is a 1xCxHxW tensor."""
    model.eval()
    with torch.enable_grad():
        activations = model.features(image).detach().requires_grad_(True)
        logit, _ = model.heads(model.pool(activations).flatten(1))
        (grads,) = torch.autograd.grad(logit.sum(), activations)

    activations, grads = activations.detach(), grads.detach()
    squared, cubed = grads.pow(2), grads.pow(3)
    denominator = 2 * squared + (activations * cubed).sum(dim=(2, 3), keepdim=True)
    alpha = squared / torch.where(denominator.abs() > 1e-12, denominator, torch.ones_like(denominator))
    weights = (alpha * grads.relu()).sum(dim=(2, 3), keepdim=True)
    cam = (weights * activations).sum(dim=1).relu()[0]
    peak = cam.max()
    if peak > 0:
        cam = cam / peak
    return cam.float().cpu().numpy()
