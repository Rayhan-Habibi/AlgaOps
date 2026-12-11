"""Pure metric helpers (no I/O).  All rates are None when undefined (0/0)."""

from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field


@dataclass
class Confusion:
    tp: int = 0
    fp: int = 0
    tn: int = 0
    fn: int = 0

    def add(self, predicted: bool, actual: bool) -> None:
        if predicted and actual:
            self.tp += 1
        elif predicted:
            self.fp += 1
        elif actual:
            self.fn += 1
        else:
            self.tn += 1

    def merge(self, other: Confusion) -> None:
        self.tp += other.tp
        self.fp += other.fp
        self.tn += other.tn
        self.fn += other.fn

    @property
    def precision(self) -> float | None:
        return ratio(self.tp, self.tp + self.fp)

    @property
    def recall(self) -> float | None:
        return ratio(self.tp, self.tp + self.fn)

    @property
    def fpr(self) -> float | None:
        return ratio(self.fp, self.fp + self.tn)

    @property
    def f1(self) -> float | None:
        p, r = self.precision, self.recall
        if p is None or r is None or p + r == 0:
            return None
        return 2 * p * r / (p + r)

    def as_dict(self) -> dict:
        d = asdict(self)
        d.update(precision=rnd(self.precision), recall=rnd(self.recall), fpr=rnd(self.fpr),
                 f1=rnd(self.f1), support=self.tp + self.fn, negatives=self.fp + self.tn)
        return d


def ratio(a: int, b: int) -> float | None:
    return None if b == 0 else a / b


def rnd(x: float | None, nd: int = 4) -> float | None:
    return None if x is None else round(x, nd)


def latency_stats(values: list[float]) -> dict:
    if not values:
        return {"n": 0, "mean": None, "p50": None, "p95": None, "max": None}
    v = sorted(values)

    def pct(p: float) -> float:
        return v[min(len(v) - 1, int(round(p * (len(v) - 1))))]
    return {"n": len(v), "mean": rnd(sum(v) / len(v), 3), "p50": rnd(pct(0.5), 3),
            "p95": rnd(pct(0.95), 3), "max": rnd(v[-1], 3)}


@dataclass
class FaultConfusion:
    """Multi-class evaluation metrics for C11 fault-signature hypotheses."""
    evaluated: int = 0
    top1_hits: int = 0
    top3_hits: int = 0
    untrusted_with_hypotheses: int = 0
    per_code: dict[str, Confusion] = field(default_factory=lambda: defaultdict(Confusion))
    matrix: dict[str, Counter] = field(default_factory=lambda: defaultdict(Counter))

    def add(self, actual_code: str, predicted_codes: list[str]) -> None:
        self.evaluated += 1
        top1 = predicted_codes[0] if predicted_codes else "NONE"
        self.matrix[actual_code][top1] += 1
        if top1 == actual_code:
            self.top1_hits += 1
        if actual_code in predicted_codes[:3]:
            self.top3_hits += 1
        codes = {actual_code} | ({top1} if top1 != "NONE" else set())
        for c in codes:
            self.per_code[c].add(top1 == c, actual_code == c)

    def merge(self, other: FaultConfusion) -> None:
        self.evaluated += other.evaluated
        self.top1_hits += other.top1_hits
        self.top3_hits += other.top3_hits
        self.untrusted_with_hypotheses += other.untrusted_with_hypotheses
        for c, conf in other.per_code.items():
            self.per_code[c].merge(conf)
        for actual, cnt in other.matrix.items():
            self.matrix[actual].update(cnt)

    def as_dict(self) -> dict:
        return {
            "evaluated": self.evaluated,
            "top1_hits": self.top1_hits,
            "top3_hits": self.top3_hits,
            "top1_accuracy": rnd(ratio(self.top1_hits, self.evaluated)),
            "top3_accuracy": rnd(ratio(self.top3_hits, self.evaluated)),
            "untrusted_with_hypotheses": self.untrusted_with_hypotheses,
            "per_code": {k: v.as_dict() for k, v in sorted(self.per_code.items())},
            "matrix": {k: dict(v) for k, v in sorted(self.matrix.items())},
        }
