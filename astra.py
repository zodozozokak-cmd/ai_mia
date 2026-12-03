import math
import os
import time

import torch
import torch.nn as nn
import torch.nn.functional as F

torch.manual_seed(42)
torch.set_num_threads(4)

BLOCK_SIZE = 128
N_LAYER = 4
N_HEAD = 4
N_EMBD = 128
DROPOUT = 0.1
BATCH_SIZE = 32
STEPS = 2500
LR = 3e-3

text = open(os.path.join(os.path.dirname(__file__), "corpus.txt"), encoding="utf-8").read()
chars = sorted(set(text))
stoi = {c: i for i, c in enumerate(chars)}
itos = {i: c for i, c in enumerate(chars)}
VOCAB = len(chars)
data = torch.tensor([stoi[c] for c in text], dtype=torch.long)


def get_batch():
    ix = torch.randint(len(data) - BLOCK_SIZE - 1, (BATCH_SIZE,))
    x = torch.stack([data[i:i + BLOCK_SIZE] for i in ix])
    y = torch.stack([data[i + 1:i + BLOCK_SIZE + 1] for i in ix])
    return x, y


class Head(nn.Module):
    def __init__(self):
        super().__init__()
        self.q = nn.Linear(N_EMBD, N_EMBD // N_HEAD)
        self.k = nn.Linear(N_EMBD, N_EMBD // N_HEAD)
        self.v = nn.Linear(N_EMBD, N_EMBD // N_HEAD)
        self.drop = nn.Dropout(DROPOUT)

    def forward(self, x):
        B, T, C = x.shape
        q = self.q(x).view(B, T, 1, C // N_HEAD).transpose(1, 2)
        k = self.k(x).view(B, T, 1, C // N_HEAD).transpose(1, 2)
        v = self.v(x).view(B, T, 1, C // N_HEAD).transpose(1, 2)
        att = (q @ k.transpose(-2, -1)) / math.sqrt(k.size(-1))
        mask = torch.tril(torch.ones(T, T, device=x.device)) == 0
        att = att.masked_fill(mask, float("-inf"))
        att = F.softmax(att, dim=-1)
        return self.drop(att @ v).transpose(1, 2).contiguous().view(B, T, C // N_HEAD)


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.ln1 = nn.LayerNorm(N_EMBD)
        self.ln2 = nn.LayerNorm(N_EMBD)
        self.attn = nn.ModuleList([Head() for _ in range(N_HEAD)])
        self.mlp = nn.Sequential(
            nn.Linear(N_EMBD, 4 * N_EMBD),
            nn.GELU(),
            nn.Linear(4 * N_EMBD, N_EMBD),
            nn.Dropout(DROPOUT),
        )

    def forward(self, x):
        x = x + torch.cat([h(self.ln1(x)) for h in self.attn], dim=-1)
        x = x + self.mlp(self.ln2(x))
        return x


class Astra(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok_emb = nn.Embedding(VOCAB, N_EMBD)
        self.pos_emb = nn.Embedding(BLOCK_SIZE, N_EMBD)
        self.blocks = nn.Sequential(*[Block() for _ in range(N_LAYER)])
        self.ln_f = nn.LayerNorm(N_EMBD)
        self.head = nn.Linear(N_EMBD, VOCAB)

    def forward(self, idx, targets=None):
        B, T = idx.shape
        pos = torch.arange(T, device=idx.device)
        x = self.tok_emb(idx) + self.pos_emb(pos)
        x = self.blocks(x)
        x = self.ln_f(x)
        logits = self.head(x)
        loss = None
        if targets is not None:
            loss = F.cross_entropy(logits.view(B * T, VOCAB), targets.view(B * T))
        return logits, loss

    @torch.no_grad()
    def generate(self, prompt, max_new_tokens=300, temperature=0.8):
        self.eval()
        idx = torch.tensor([stoi[c] for c in prompt], dtype=torch.long).unsqueeze(0)
        for _ in range(max_new_tokens):
            ctx = idx[:, -BLOCK_SIZE:]
            logits, _ = self(ctx)
            probs = F.softmax(logits[:, -1, :] / temperature, dim=-1)
            nxt = torch.multinomial(probs, 1)
            idx = torch.cat([idx, nxt], dim=1)
        self.train()
        return "".join(itos[i] for i in idx[0].tolist())


model = Astra()
n_params = sum(p.numel() for p in model.parameters())
print(f"Модель «Астра» | параметры: {n_params:,} | словарь: {VOCAB} символов | слоёв: {N_LAYER}")

opt = torch.optim.AdamW(model.parameters(), lr=LR)
start = time.time()
for step in range(1, STEPS + 1):
    x, y = get_batch()
    _, loss = model(x, y)
    opt.zero_grad(set_to_none=True)
    loss.backward()
    opt.step()
    if step % 250 == 0 or step == 1:
        print(f"шаг {step:5d} | loss: {loss.item():.4f} | {time.time() - start:.0f}с")

ckpt = os.path.join(os.path.dirname(__file__), "astra_ckpt.pt")
torch.save(model.state_dict(), ckpt)

import numpy as np
npz = os.path.join(os.path.dirname(__file__), "astra_weights.npz")
sd = torch.load(ckpt, map_location="cpu")
np.savez(npz, **{k: v.numpy() for k, v in sd.items()})
print(f"\nЧекпоинт сохранён: {ckpt}")
print(f"Веса для приложения: {npz}\n")

print("=== Генерация (prompt: «Привет») ===")
print(model.generate("Привет", 400, temperature=0.7))
print("\n=== Генерация (prompt: «— Как тебя зовут?») ===")
print(model.generate("— Как тебя зовут?", 300, temperature=0.7))
