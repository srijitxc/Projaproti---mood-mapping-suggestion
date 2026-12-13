import io
import zipfile
from pathlib import Path

import h5py
import numpy as np


def fuse_conv_bn(w, b, bg, bb, bm, bv, eps=1e-3):
    scale = bg / np.sqrt(bv + eps)
    w_fused = w * scale
    b_fused = (b - bm) * scale + bb
    return w_fused, b_fused


def fuse_dense_bn(w, b, bg, bb, bm, bv, eps=1e-3):
    scale = bg / np.sqrt(bv + eps)
    w_fused = w * scale
    b_fused = (b - bm) * scale + bb
    return w_fused, b_fused


class NumpyEmotionModel:
    """Pure NumPy inference engine for best_model.keras.
    Requires no TensorFlow or native C++ libraries, avoiding OS application control blocks.
    """

    def __init__(self, model_path: Path | str):
        model_path = Path(model_path)
        with zipfile.ZipFile(model_path) as z:
            with h5py.File(io.BytesIO(z.read("model.weights.h5")), "r") as f:
                self.w1, self.b1 = fuse_conv_bn(
                    f["layers"]["conv2d"]["vars"]["0"][:],
                    f["layers"]["conv2d"]["vars"]["1"][:],
                    f["layers"]["batch_normalization"]["vars"]["0"][:],
                    f["layers"]["batch_normalization"]["vars"]["1"][:],
                    f["layers"]["batch_normalization"]["vars"]["2"][:],
                    f["layers"]["batch_normalization"]["vars"]["3"][:],
                )
                self.w1 = self.w1.reshape(-1, self.w1.shape[-1])

                self.w2, self.b2 = fuse_conv_bn(
                    f["layers"]["conv2d_1"]["vars"]["0"][:],
                    f["layers"]["conv2d_1"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_1"]["vars"]["0"][:],
                    f["layers"]["batch_normalization_1"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_1"]["vars"]["2"][:],
                    f["layers"]["batch_normalization_1"]["vars"]["3"][:],
                )
                self.w2 = self.w2.reshape(-1, self.w2.shape[-1])

                self.w3, self.b3 = fuse_conv_bn(
                    f["layers"]["conv2d_2"]["vars"]["0"][:],
                    f["layers"]["conv2d_2"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_2"]["vars"]["0"][:],
                    f["layers"]["batch_normalization_2"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_2"]["vars"]["2"][:],
                    f["layers"]["batch_normalization_2"]["vars"]["3"][:],
                )
                self.w3 = self.w3.reshape(-1, self.w3.shape[-1])

                self.w4, self.b4 = fuse_conv_bn(
                    f["layers"]["conv2d_3"]["vars"]["0"][:],
                    f["layers"]["conv2d_3"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_3"]["vars"]["0"][:],
                    f["layers"]["batch_normalization_3"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_3"]["vars"]["2"][:],
                    f["layers"]["batch_normalization_3"]["vars"]["3"][:],
                )
                self.w4 = self.w4.reshape(-1, self.w4.shape[-1])

                self.wd1, self.bd1 = fuse_dense_bn(
                    f["layers"]["dense"]["vars"]["0"][:],
                    f["layers"]["dense"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_4"]["vars"]["0"][:],
                    f["layers"]["batch_normalization_4"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_4"]["vars"]["2"][:],
                    f["layers"]["batch_normalization_4"]["vars"]["3"][:],
                )
                self.wd2, self.bd2 = fuse_dense_bn(
                    f["layers"]["dense_1"]["vars"]["0"][:],
                    f["layers"]["dense_1"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_5"]["vars"]["0"][:],
                    f["layers"]["batch_normalization_5"]["vars"]["1"][:],
                    f["layers"]["batch_normalization_5"]["vars"]["2"][:],
                    f["layers"]["batch_normalization_5"]["vars"]["3"][:],
                )
                self.wd3 = f["layers"]["dense_2"]["vars"]["0"][:]
                self.bd3 = f["layers"]["dense_2"]["vars"]["1"][:]

    def _conv_relu_pool(self, x, w_mat, b, kh, kw):
        H, W, C = x.shape
        ph, pw = kh // 2, kw // 2
        x_pad = np.pad(x, ((ph, ph), (pw, pw), (0, 0)), mode="constant")
        windows = np.lib.stride_tricks.sliding_window_view(x_pad, (kh, kw), axis=(0, 1))
        col = np.ascontiguousarray(windows.transpose(0, 1, 3, 4, 2)).reshape(
            H * W, kh * kw * C
        )
        out = col @ w_mat + b
        np.maximum(out, 0, out=out)
        return out.reshape(H // 2, 2, W // 2, 2, -1).max(axis=(1, 3))

    def _predict_single(self, x):
        x = self._conv_relu_pool(x, self.w1, self.b1, 3, 3)
        x = self._conv_relu_pool(x, self.w2, self.b2, 5, 5)
        x = self._conv_relu_pool(x, self.w3, self.b3, 3, 3)
        x = self._conv_relu_pool(x, self.w4, self.b4, 3, 3)
        feat = x.reshape(1, -1)
        d1 = np.maximum(feat @ self.wd1 + self.bd1, 0)
        d2 = np.maximum(d1 @ self.wd2 + self.bd2, 0)
        logits = d2 @ self.wd3 + self.bd3
        exp_l = np.exp(logits - np.max(logits, axis=-1, keepdims=True))
        return (exp_l / np.sum(exp_l, axis=-1, keepdims=True))[0]

    def predict(self, x, *args, **kwargs):
        if x.ndim == 4:
            batch_size = x.shape[0]
            results = [self._predict_single(x[i]) for i in range(batch_size)]
            return np.array(results)
        return np.array([self._predict_single(x)])


def load_emotion_model(model_path: Path | str):
    """Load model with pure NumPy engine, avoiding TensorFlow DLL and Smart App Control blocks."""
    return NumpyEmotionModel(model_path)
