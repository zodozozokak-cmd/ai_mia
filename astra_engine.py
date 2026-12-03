import math
import os

import numpy as np

BLOCK_SIZE = 128
N_HEAD = 4
N_LAYER = 4


def layer_norm(x, w, b, eps=1e-5):
    m = x.mean(-1, keepdims=True)
    v = x.var(-1, keepdims=True)
    return (x - m) / np.sqrt(v + eps) * w + b


def gelu(x):
    return 0.5 * x * (1.0 + np.tanh(math.sqrt(2.0 / math.pi) * (x + 0.044715 * x ** 3)))


def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)


def linear(x, w, b):
    return x @ w.T + b


class AstraEngine:
    def __init__(self, weights_path, corpus_path):
        d = os.path.dirname(os.path.abspath(weights_path))
        self.w = {k: v.astype(np.float32) for k, v in np.load(weights_path).items()}
        vocab_path = os.path.join(d, "vocab.txt")
        if os.path.exists(vocab_path) and os.path.getsize(vocab_path) > 0:
            self.chars = open(vocab_path, encoding="utf-8").read()
        else:
            self.chars = "".join(sorted(set(open(corpus_path, encoding="utf-8").read())))
            open(vocab_path, "w", encoding="utf-8").write(self.chars)
        self.stoi = {c: i for i, c in enumerate(self.chars)}
        self.itos = {i: c for i, c in enumerate(self.chars)}
        self.vocab = len(self.chars)

    def _head(self, x, i, h):
        w = self.w
        B, T, C = x.shape
        H = C // N_HEAD
        q = linear(x, w[f"blocks.{i}.attn.{h}.q.weight"], w[f"blocks.{i}.attn.{h}.q.bias"])[:, None, :, :]
        k = linear(x, w[f"blocks.{i}.attn.{h}.k.weight"], w[f"blocks.{i}.attn.{h}.k.bias"])[:, None, :, :]
        v = linear(x, w[f"blocks.{i}.attn.{h}.v.weight"], w[f"blocks.{i}.attn.{h}.v.bias"])[:, None, :, :]
        att = (q @ k.transpose(0, 1, 3, 2)) / math.sqrt(H)
        mask = np.triu(np.ones((T, T), dtype=bool), 1)
        att = np.where(mask, -1e9, att)
        att = softmax(att, axis=-1)
        out = (att @ v).transpose(0, 2, 1, 3).reshape(B, T, H)
        return out

    def forward(self, idx):
        w = self.w
        T = len(idx)
        x = w["tok_emb.weight"][idx]
        if x.ndim == 2:
            x = x[None, :, :]
        x = x + w["pos_emb.weight"][:T]
        for i in range(N_LAYER):
            xn = layer_norm(x, w[f"blocks.{i}.ln1.weight"], w[f"blocks.{i}.ln1.bias"])
            heads = np.concatenate([self._head(xn, i, h) for h in range(N_HEAD)], axis=-1)
            x = x + heads
            xn = layer_norm(x, w[f"blocks.{i}.ln2.weight"], w[f"blocks.{i}.ln2.bias"])
            h1 = linear(xn, w[f"blocks.{i}.mlp.0.weight"], w[f"blocks.{i}.mlp.0.bias"])
            h2 = linear(gelu(h1), w[f"blocks.{i}.mlp.2.weight"], w[f"blocks.{i}.mlp.2.bias"])
            x = x + h2
        x = layer_norm(x, w["ln_f.weight"], w["ln_f.bias"])
        return linear(x, w["head.weight"], w["head.bias"])

    def generate(self, prompt, max_new_tokens=300, temperature=0.8, seed=None):
        rng = np.random.default_rng(seed)
        idx = [self.stoi[c] for c in prompt]
        for _ in range(max_new_tokens):
            ctx = idx[-BLOCK_SIZE:]
            logits = self.forward(ctx)[0, -1, :]
            if temperature <= 0:
                nxt = int(np.argmax(logits))
            else:
                p = softmax(logits / temperature)
                nxt = int(rng.choice(self.vocab, p=p))
            idx.append(nxt)
        return "".join(self.itos[i] for i in idx)
