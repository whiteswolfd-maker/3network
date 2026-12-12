"""Pipeline-style architecture sample for ShockNet / ContactNet / AirNet.

Layout follows the reference paper Fig.4 row by row:
input box -> neuron columns -> raw head output -> physical parameterisation ->
automatic differentiation -> governing equations/constraints -> loss block
(with an explicit loss-linking node).  Coupling arrows carry R_s, D_s,
R_c, R_dot; the contact/air hand-off uses parameter isolation (detach).

All network shapes and closures are read from contact_air/models.py.
"""
from __future__ import annotations

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Circle

plt.rcParams.update({
    "font.family": ["Times New Roman", "Microsoft YaHei", "SimHei"],
    "mathtext.fontset": "stix",
    "axes.unicode_minus": False,
    "pdf.fonttype": 42,
    "ps.fonttype": 42,
})

OUT = (r"F:\2-codex-coupled-handoff-pinn\pinn\outputs\paper_figures_20261210"
       r"\figures\图3_网络架构_流程样图")

INK, EDGE, MUTED = "#1B2631", "#2C3E50", "#7F8C8D"
C_IN, C_HID, C_RAW = "#CDE8D2", "#D6E4F0", "#E3EDF7"
C_AD, C_EQ, C_LOSS = "#F6D9DC", "#E9E2F2", "#DCE9DC"
C_CLOSE = "#FFFFFF"
C_LINK = "#8E44AD"

X = dict(box_l=2.0, box_r=12.5, nin=17.0, h1=24.5, h2=31.0,
         raw_l=36.0, raw_r=47.5, cl_l=50.5, cl_r=66.5,
         ad_l=69.0, ad_r=78.5, eq_l=81.0, eq_r=104.0,
         ls_l=107.0, ls_r=120.0, lg_l=126.0, lg_r=148.0)

fig, ax = plt.subplots(figsize=(15.8, 9.4))
ax.set_xlim(0, 150)
ax.set_ylim(0, 92)
ax.axis("off")
ax.set_aspect("equal")


def rbox(x0, y0, x1, y1, fc, ec=EDGE, lw=0.9, rs=0.8):
    ax.add_patch(FancyBboxPatch((x0, y0), x1 - x0, y1 - y0,
                                boxstyle=f"round,pad=0.2,rounding_size={rs}",
                                linewidth=lw, edgecolor=ec, facecolor=fc, zorder=2))


def neuron(x, y, fc=C_HID, r=1.3):
    ax.add_patch(Circle((x, y), r, facecolor=fc, edgecolor=EDGE, lw=0.7, zorder=3))


def column(x, yc, n, fc=C_HID, dy=4.4):
    ys = [yc + (i - (n - 1) / 2) * dy for i in range(n)]
    for y in ys:
        neuron(x, y, fc)
    return ys


def connect(x0, ys0, x1, ys1):
    for y0 in ys0:
        for y1 in ys1:
            ax.plot([x0 + 1.3, x1 - 1.3], [y0, y1], color="#95A5A6", lw=0.42, zorder=1)


def arrow(p0, p1, ls="-", color=EDGE, lw=0.9, rad=0.0, ms=9):
    ax.add_patch(FancyArrowPatch(p0, p1, arrowstyle="-|>", mutation_scale=ms,
                                 linewidth=lw, color=color, zorder=4, linestyle=ls,
                                 shrinkA=0, shrinkB=0,
                                 connectionstyle=f"arc3,rad={rad}"))


def label(x, y, s, fs=8.0, color=INK, ha="center", va="center", rot=0, weight="normal"):
    ax.text(x, y, s, ha=ha, va=va, fontsize=fs, color=color, zorder=5,
            rotation=rot, fontweight=weight)


def row(yc, name, inputs, hid_note, raw_lines, close_title, close_lines,
        ad_label, eq_title, eq_lines, loss_title):
    # input box
    rbox(X["box_l"], yc - 7.4, X["box_r"], yc + 7.4, C_IN)
    label(7.25, yc + 5.0, "输入", fs=8.2)
    for i, s in enumerate(inputs):
        label(7.25, yc + 1.3 - i * 3.6, s, fs=8.0)
    arrow((X["box_r"] + 0.2, yc), (X["nin"] - 1.5, yc))

    ys_in = column(X["nin"], yc, len(inputs), C_IN)
    ys_h1 = column(X["h1"], yc, 4)
    ys_h2 = column(X["h2"], yc, 4)
    connect(X["nin"], ys_in, X["h1"], ys_h1)
    connect(X["h1"], ys_h1, X["h2"], ys_h2)
    label(27.75, yc + 10.4, hid_note, fs=7.3, color=MUTED)
    label(27.75, yc - 11.6, name, fs=9.2, weight="bold")

    # raw head output
    rbox(X["raw_l"], yc - 4.6, X["raw_r"], yc + 4.6, C_RAW)
    for i, s in enumerate(raw_lines):
        label((X["raw_l"] + X["raw_r"]) / 2, yc + 1.5 - i * 3.0, s, fs=7.9)
    arrow((X["h2"] + 1.3, yc), (X["raw_l"] - 0.2, yc))

    # physical parameterisation
    rbox(X["cl_l"], yc - 8.2, X["cl_r"], yc + 8.2, C_CLOSE, ec=MUTED)
    label((X["cl_l"] + X["cl_r"]) / 2, yc + 5.6, close_title, fs=8.0)
    for i, s in enumerate(close_lines):
        label((X["cl_l"] + X["cl_r"]) / 2, yc + 2.0 - i * 2.8, s, fs=7.3)
    arrow((X["raw_r"] + 0.2, yc), (X["cl_l"] - 0.2, yc))

    # automatic differentiation
    rbox(X["ad_l"], yc - 4.6, X["ad_r"], yc + 4.6, C_AD)
    label(((X["ad_l"] + X["ad_r"]) / 2), yc + 1.2, "自动微分", fs=7.7)
    label(((X["ad_l"] + X["ad_r"]) / 2), yc - 1.9, ad_label, fs=7.5)
    arrow((X["cl_r"] + 0.2, yc), (X["ad_l"] - 0.2, yc))

    # equations / constraints
    rbox(X["eq_l"], yc - 7.2, X["eq_r"], yc + 7.2, C_EQ)
    label(((X["eq_l"] + X["eq_r"]) / 2), yc + 5.0, eq_title, fs=8.1)
    for i, s in enumerate(eq_lines):
        label(((X["eq_l"] + X["eq_r"]) / 2), yc + 1.4 - i * 3.1, s, fs=7.3)
    arrow((X["ad_r"] + 0.2, yc), (X["eq_l"] - 0.2, yc))

    # loss block with loss-linking node
    rbox(X["ls_l"], yc - 5.8, X["ls_r"], yc + 5.8, C_LOSS)
    label(((X["ls_l"] + X["ls_r"]) / 2), yc + 3.9, loss_title, fs=8.0)
    rbox(X["ls_l"] + 1.7, yc - 4.4, X["ls_r"] - 1.7, yc + 0.2, "white",
         ec=MUTED, lw=0.75, rs=0.45)
    label(((X["ls_l"] + X["ls_r"]) / 2), yc - 2.1, "损失链接节点", fs=6.4)
    arrow((X["eq_r"] + 0.2, yc + 0.6), (X["ls_l"] - 0.2, yc + 0.6))
    arrow(((X["ls_l"] + X["ls_r"]) / 2, yc + 2.9),
          ((X["ls_l"] + X["ls_r"]) / 2, yc + 0.5), color=MUTED, lw=0.8)


# ------------------------------------------------------------------ three rows
row(74.0, "激波网络 ShockNet（128×6）",
    ["$t$", "$R_0$"], "Chebyshev-30 时间特征 · 32 点 Gauss–Legendre",
    ["$a(t,R_0)$", "$b(t,R_0)$"],
    "物理参数化",
    ["$M=1+\\mathrm{softplus}(a)$",
     "$R_s=R_0+R_0\\,\\mathrm{softplus}(b)+c_\\infty\\!\\int M\\,d\\tau$",
     "$D_s=c_\\infty\\,M$"],
    "$\\partial/\\partial t$",
    "约束与初值",
    ["初始条件 / 位置观测数据", "Rankine–Hugoniot 右边界", "$L_{ic}+L_{data}+L_{RH}+L_{pde}$"],
    "激波损失")

row(46.0, "接触面网络 ContactNet（100×6）",
    ["$t$", "$R_0$", "$R_s$"], "Chebyshev-30 时间特征",
    ["$\\mathrm{raw}(t,R_0,R_s)$"],
    "有界映射",
    ["$R_c=R_s\\,\\sigma(\\mathrm{raw})$",
     "$\\dot R_c=\\partial R_c/\\partial t$",
     "乘积法则自动微分"],
    "$\\partial/\\partial t$",
    "界面约束",
    ["区间铰链（越界才惩罚）", "光滑度正则 / 初始条件", "$L_{interval}+L_{smooth}+L_{ic}$"],
    "界面损失")

row(18.0, "流场网络 AirNet（64×10）",
    ["$\\zeta$", "$t$", "$R_0$"], "tanh 主干 · 三个线性输出头",
    ["$\\rho^*$", "$u^*$", "$p^*$"],
    "尺度反归一化",
    ["$\\rho=\\tilde\\rho\\,\\mathrm{softplus}(\\rho^*)$",
     "$p=\\tilde p\\,\\mathrm{softplus}(p^*)$",
     "$u=\\tilde u\\,u^*$",
     "$E=[p/(\\gamma-1)+(1/2)\\rho u^2]/\\rho$"],
    "$\\partial/\\partial\\zeta,\\ \\partial/\\partial t$",
    "守恒方程",
    ["连续性 / 动量 / 能量", "界面运动学与压力平衡", "$L_{pde}+L_{data}+L_{ic}+L_{interface}+L_{right}$"],
    "流场损失")

# ------------------------------------------------------------ coupling arrows
cx = (X["cl_l"] + X["cl_r"]) / 2
arrow((cx, 65.8), (cx, 54.2), ls="--", color=C_LINK)
label(cx + 1.8, 60.1, "$R_s,\\ D_s$", fs=7.8, color=C_LINK, ha="left")
arrow((cx, 37.8), (cx, 26.2), ls="--", color=C_LINK)
label(cx + 1.8, 32.1, "$R_c,\\ \\dot R_c$", fs=7.8, color=C_LINK, ha="left")
label(cx + 1.8, 29.4, "参数隔离：detach，不回传梯度", fs=6.6, color=MUTED, ha="left")

# data branch note above the constraint column
rbox(X["eq_l"], 85.0, X["eq_r"], 90.2, "white", ec=MUTED)
label(((X["eq_l"] + X["eq_r"]) / 2) - 5.0, 87.6, "观测数据（归一化）", fs=7.8)
label(((X["eq_l"] + X["eq_r"]) / 2) + 5.5, 87.6, "权重", fs=7.8)
label(((X["eq_l"] + X["eq_r"]) / 2) + 11.0, 87.6, "$\\lambda_d$", fs=7.8)
for y in (74.0, 46.0, 18.0):
    arrow(((X["eq_l"] + X["eq_r"]) / 2, 85.0),
          ((X["eq_l"] + X["eq_r"]) / 2, y + 7.2), ls=":", color=MUTED, lw=0.7)

# loss bus
lx_c = (X["ls_l"] + X["ls_r"]) / 2
arrow((lx_c, 68.2), (lx_c, 51.8), ls="--", color=MUTED, lw=0.8)
arrow((lx_c, 40.2), (lx_c, 23.8), ls="--", color=MUTED, lw=0.8)

rbox(X["ls_l"], 1.2, X["ls_r"], 10.0, C_LOSS)
label(lx_c, 6.9, "总损失", fs=8.0)
label(lx_c, 3.6, "$L=L_{air}+L_{contact}+L_{shock}$", fs=6.5)
arrow((lx_c, 12.2), (lx_c, 10.2), color=MUTED, lw=0.8)

rbox(72.0, 1.2, 96.0, 10.0, "white")
label(84.0, 6.9, "Adam 优化器", fs=8.0)
label(84.0, 3.6, "Air $10^{-4}$ · Contact $10^{-4}$ · Shock $3\\times10^{-3}$", fs=6.6)
arrow((X["ls_l"] - 0.2, 5.6), (96.2, 5.6), color=MUTED, lw=0.9)

# legend
label((X["lg_l"] + X["lg_r"]) / 2 - 6.0, 80.0, "图例", fs=8.8, ha="left")
items = [(C_IN, "输入值"), (C_HID, "神经元"), (C_RAW, "原始头输出"),
         (C_AD, "自动微分"), (C_EQ, "方程 / 约束"), (C_LOSS, "损失块")]
for i, (fc, name) in enumerate(items):
    yy = 75.0 - i * 4.7
    rbox(X["lg_l"], yy - 1.3, X["lg_l"] + 3.2, yy + 1.3, fc)
    label(X["lg_l"] + 4.4, yy, name, fs=7.8, ha="left")
yy = 75.0 - len(items) * 4.7
rbox(X["lg_l"], yy - 1.3, X["lg_l"] + 3.2, yy + 1.3, "white", ec=MUTED, lw=0.75, rs=0.45)
label(X["lg_l"] + 4.4, yy, "损失链接节点", fs=7.8, ha="left")

fig.subplots_adjust(left=0.004, right=0.996, top=0.996, bottom=0.004)
fig.savefig(OUT + ".png", dpi=400, bbox_inches="tight", facecolor="white")
fig.savefig(OUT + ".pdf", bbox_inches="tight", facecolor="white")
print("saved", OUT + ".png")