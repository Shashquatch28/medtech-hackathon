"""Model plumbing, with random weights so nothing is downloaded."""

import subprocess
import sys

import numpy as np
import pytest
from conftest import BACKEND, png_bytes, synthetic_fundus

torch = pytest.importorskip("torch")

from dr.gradcam import grad_cam_pp  # noqa: E402
from dr.model import DRNet, load_checkpoint, mc_dropout, save_checkpoint  # noqa: E402
from dr.predictor import ModelPredictor  # noqa: E402
from dr.preprocess import preprocess  # noqa: E402


def test_forward_mc_dropout_and_gradcam():
    torch.manual_seed(0)
    model = DRNet()
    x = torch.randn(2, 3, 224, 224)
    # With random weights the default BatchNorm statistics zero out every feature,
    # so take the statistics from this batch first.
    for module in model.modules():
        if isinstance(module, torch.nn.BatchNorm2d):
            module.momentum = 1.0
    with torch.no_grad():
        model.train()(x)
    binary, severity = model.eval()(x)
    assert binary.shape == (2,) and severity.shape == (2, 5)

    logits, probabilities = mc_dropout(model, x, passes=8)
    assert logits.shape == (8, 2) and probabilities.shape == (2, 5)
    assert logits.std(axis=0).min() > 0  # dropout really is active
    assert not model.dropout.training
    np.testing.assert_allclose(probabilities.sum(1), 1, rtol=1e-5)

    cam = grad_cam_pp(model, x[:1])
    assert cam.shape == (7, 7)
    assert 0 <= cam.min() and cam.max() <= 1
    assert all(p.grad is None for p in model.parameters())


def test_checkpoint_round_trip_and_predictor(tmp_path):
    torch.manual_seed(0)
    path = tmp_path / "model.pt"
    meta = {"temperature": 1.5, "threshold": 0.4, "defer_below": 0.6}
    save_checkpoint(path, DRNet(), meta)
    _, loaded = load_checkpoint(path, torch.device("cpu"))
    assert loaded == meta
    prediction = ModelPredictor(path, passes=5, device="cpu").predict(
        preprocess(synthetic_fundus()).image
    )
    assert prediction.prob_samples.shape == (5,)
    assert prediction.threshold == 0.4


def test_train_then_evaluate_on_synthetic_data(tmp_path):
    """Runs both scripts end to end on a tiny fake dataset; checks plumbing, not accuracy."""
    images = tmp_path / "train_images"
    images.mkdir()
    rows = ["id_code,diagnosis"]
    for i in range(60):
        (images / f"img{i}.png").write_bytes(png_bytes(synthetic_fundus(320, 300, seed=i)))
        rows.append(f"img{i},{i % 5}")
    (tmp_path / "train.csv").write_text("\n".join(rows))

    def run(script, *args):
        done = subprocess.run(
            [sys.executable, BACKEND / "scripts" / script, *args],
            cwd=tmp_path,
            capture_output=True,
            text=True,
        )
        assert done.returncode == 0, done.stdout + done.stderr

    run(
        "train.py", "--data-dir", str(tmp_path), "--epochs", "1", "--batch-size", "8",
        "--workers", "0", "--device", "cpu", "--no-pretrained", "--passes", "4",
    )
    assert (tmp_path / "checkpoints" / "test_report.json").exists()
    run(
        "evaluate.py", "--csv", str(tmp_path / "train.csv"), "--images-dir", str(images),
        "--id-col", "id_code", "--label-col", "diagnosis", "--workers", "0",
        "--device", "cpu", "--passes", "4",
    )
    assert (tmp_path / "outputs" / "eval" / "curves.png").exists()
