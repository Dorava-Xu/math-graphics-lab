# Math Graphics Lab · 数学图形实验

纯前端 WebGL / Canvas2D 交互式数学视觉艺术与连续波纹实验合集（零外部依赖、零音频、原生 179Hz GPU 实时渲染）。

**在线体验（GitHub Pages）**：https://dorava-xu.github.io/math-graphics-lab/

## 展品目录

| 编号 | 作品 | 入口 | 核心机制 |
|---|---|---|---|
| **01** | **宽波造形 · 8 大宽距雕塑** | [`wide_forms.html`](https://dorava-xu.github.io/math-graphics-lab/wide_forms.html) | 还原最初 v4 大间距（28px）黑底细白零等值线与 RGB 马鞍棱镜；水母/分裂/莲花/双星/双台风/∞环/花瓶/孤岛 8 造形液态切景 + 拖拽波源 + 宣纸版画 |
| **02** | **塑波 · 等高线地形导流** | [`contour_flow.html`](https://dorava-xu.github.io/math-graphics-lab/contour_flow.html) | 同一连续高度场同时驱动波纹 3D 浮雕弯折受光与真实梯度 −∇H 光珠物理；左键隆起山脊/右键挖出河谷 + 6 关拓扑解谜 + 自由沙盒 |
| **03** | **波纹战机 (v16)** | [`wave_shooter.html`](https://dorava-xu.github.io/math-graphics-lab/wave_shooter.html) | 平静有序连续底波 + 击打原地零叠加多焦点乱波搅乱 + 同场一体波纹字 + 5 色自定义与 14 项实时参数 |
| **04** | **GPU 真 3D 波纹显示器 (v12)** | [`wave_ui.html`](https://dorava-xu.github.io/math-graphics-lab/wave_ui.html) | WebGL 光线步进 3D 雕塑（胸像/三叶结/鹦鹉螺/凹槽球）+ 诗词/本地图片精确 SDF 液态形变 + 中键/右键 360° 拖转 |
| **05** | **11 数学结构 × 6 交互总工坊** | [`studio.html`](https://dorava-xu.github.io/math-graphics-lab/studio.html) | Cube Wave / Bitcrusher / Molecules / Fourier / Wave 干涉 / Quadtree / Lenses / Truchet / Hilbert / Voronoi / Slit-Scan × 手绘/凝视/键盘/麦克风/姿态/滚轮 |
| **06** | **Wave 图像与雕塑全息工坊** | [`wave_lab.html`](https://dorava-xu.github.io/math-graphics-lab/wave_lab.html) | 拖拽本地图片实时波纹重绘 + 相位全息/驻波雕版/轮廓共振 + 画线波前显影 |
| **归档** | **静默波纹 / 01-BIT 界面** | [`silent_wave.html`](https://dorava-xu.github.io/math-graphics-lab/silent_wave.html) · [`bit1_studio.html`](https://dorava-xu.github.io/math-graphics-lab/bit1_studio.html) | 早期射线声呐潜行与 1-Bit 抖动界面实验留档 |

## 本地运行

```bash
node serve_local.mjs
# 打开 http://localhost:4173/
```
