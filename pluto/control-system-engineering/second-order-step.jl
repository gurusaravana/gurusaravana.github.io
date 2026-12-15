### A Pluto.jl notebook ###
# v0.20.4

using Markdown
using InteractiveUtils

# This Pluto notebook uses @bind for interactivity. When running this notebook outside of Pluto, the following 'mock version' of @bind gives bound variables a default value (instead of an error).
macro bind(def, element)
    #! format: off
    return quote
        local iv = try Base.loaded_modules[Base.PkgId(Base.UUID("6e696c72-6542-2067-7265-42206c756150"), "AbstractPlutoDingetjes")].Bonds.initial_value catch; b -> missing; end
        local el = $(esc(element))
        global $(esc(def)) = Core.applicable(Base.get, el) ? Base.get(el) : iv(el)
        el
    end
    #! format: on
end

# ╔═╡ 21d05a40-7ab3-4e0c-84b6-be42711b86f1
md"""
# Second-order step response with ControlSystems.jl

*Control System Engineering (EEE2510), Lesson 8 · Saravanakumar G*

This notebook computes the unit-step response of the standard second-order system

```math
G(s) = \frac{K\,\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}
```

with [ControlSystems.jl](https://juliacontrol.github.io/ControlSystems.jl/stable/) (the `ControlSystemsBase` package). Move the sliders to see how the **gain** ``K`` and the **damping ratio** ``\zeta`` change the response.

- **Part 1** works right here in the web page. Julia computed every slider position when the site was built.
- **Part 2** recomputes with Julia for *any* value. It needs a running Julia: press **Edit or run this notebook → binder** at the top right (free, takes a few minutes to start), or run the file on your own computer.
"""

# ╔═╡ e95c9fbe-159a-4739-8351-10cb6e5818a4
using ControlSystemsBase, PlutoUI, HypertextLiteral

# ╔═╡ 7fb0afb2-0e2b-4857-8a02-49df5885840c
md"""
## The model

The natural frequency is fixed at ``\omega_n = 2`` rad/s so that you can focus on ``K`` and ``\zeta``. The function below builds ``G(s)`` as a transfer function object.
"""

# ╔═╡ 40f13ece-2e50-4232-9e2c-3bedf35c9ea9
ωn = 2.0

# ╔═╡ ca8f04eb-eba6-4b54-b1f9-7ab4ca5e7727
second_order(K, ζ; ωn = ωn) = tf(K * ωn^2, [1, 2ζ * ωn, ωn^2])

# ╔═╡ 660742f8-6d16-416f-8cae-63710b7da678
second_order(1, 0.5)

# ╔═╡ 8bcd1e3a-8329-4b42-8af0-239f7ba0d34f
md"""
The time-domain specifications (Lesson 8) are read from the computed response: percent overshoot, peak time, rise time (10 % to 90 %) and the 2 % settling time.
"""

# ╔═╡ 4555a7b8-2949-4a04-84e8-4e966944d4fe
function specs(y, t, K)
	yss = K
	ymax, ipk = findmax(y)
	Mp = max(0.0, (ymax - yss) / yss * 100)
	i10 = findfirst(>=(0.1yss), y)
	i90 = findfirst(>=(0.9yss), y)
	tr = (i10 === nothing || i90 === nothing) ? nothing : t[i90] - t[i10]
	iout = findlast(v -> abs(v - yss) > 0.02yss, y)
	ts = iout === nothing ? 0.0 : (iout == length(y) ? nothing : t[iout + 1])
	tp = Mp > 0.05 ? t[ipk] : nothing
	r(x) = x === nothing ? nothing : round(x; digits = 2)
	(Mp = round(Mp; digits = 1), tp = r(tp), tr = r(tr), ts = r(ts))
end

# ╔═╡ 2464acbe-b042-4b8f-9049-9eb98e27c005
function polestring(G)
	p = sort(poles(G); by = z -> (real(z), imag(z)))
	f(z) = abs(imag(z)) < 1e-9 ? string(round(real(z); digits = 3)) :
		string(round(real(z); digits = 3), imag(z) > 0 ? " + j" : " − j", round(abs(imag(z)); digits = 3))
	join(f.(p), ",  ")
end

# ╔═╡ 8475e393-ab33-4248-a034-744774b8fbf1
damping_type(ζ) = ζ == 0 ? "undamped" : ζ < 1 ? "underdamped" : ζ == 1 ? "critically damped" : "overdamped"

# ╔═╡ 7b07bd6b-17fc-47aa-a769-9f786a36f707
md"""
## Part 1 · Explore (works in the web page)

Julia worked out the response for every combination of the slider values below when the website was built (``6 \times 11 = 66`` step responses). The grey dashed curve is the critically damped case (``\zeta = 1``) with the same ``K``, for comparison. The shaded band is ±2 % of the final value.
"""

# ╔═╡ 9f1ec6fd-6107-4168-8f9c-9d107d3ce3f3
begin
	t_grid = 0:0.025:8
	Ks = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0]
	ζs = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1.0, 1.5, 2.0]
	grid = [[begin
		Gk = second_order(K, ζ)
		yk = vec(step(Gk, t_grid).y)
		(y = round.(yk; digits = 4), specs(yk, t_grid, K)..., poles = polestring(Gk),
			kind = damping_type(ζ))
	end for ζ in ζs] for K in Ks]
	length(Ks) * length(ζs)
end

# ╔═╡ 1ca55cd6-203d-484e-be6d-1e79726acb1e
const PLOT_JS = """
function niceStep(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const m = x / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}
function drawStep(cv, t, curves, final, ymax) {
  const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth || 640, H = cv.clientHeight || 320;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const fg = getComputedStyle(cv).color || '#333';
  const L = 50, R = 14, T = 14, B = 40, pw = W - L - R, ph = H - T - B;
  const tmax = t[t.length - 1];
  const X = v => L + v / tmax * pw, Y = v => T + (1 - v / ymax) * ph;
  const line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  g.font = '12px system-ui, sans-serif';
  g.fillStyle = 'rgba(46, 160, 67, 0.13)';
  g.fillRect(L, Y(final * 1.02), pw, Y(final * 0.98) - Y(final * 1.02));
  g.lineWidth = 1; g.strokeStyle = 'rgba(128,128,128,0.28)'; g.fillStyle = fg;
  const ys = niceStep(ymax / 5);
  for (let v = 0; v <= ymax + 1e-9; v += ys) {
    line(L, Y(v), L + pw, Y(v));
    g.textAlign = 'right'; g.fillText(+v.toFixed(2), L - 6, Y(v) + 4);
  }
  for (let v = 0; v <= tmax + 1e-9; v += 1) {
    line(X(v), T, X(v), T + ph);
    g.textAlign = 'center'; g.fillText(v, X(v), T + ph + 16);
  }
  g.fillText('time t (s)', L + pw / 2, H - 4);
  g.save(); g.translate(12, T + ph / 2); g.rotate(-Math.PI / 2); g.fillText('output y(t)', 0, 0); g.restore();
  g.setLineDash([5, 4]); g.strokeStyle = 'rgba(128,128,128,0.8)'; line(L, Y(final), L + pw, Y(final)); g.setLineDash([]);
  g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip();
  for (const c of curves) {
    g.strokeStyle = c.color; g.lineWidth = c.width || 2.4; g.setLineDash(c.dash || []);
    g.beginPath();
    for (let i = 0; i < t.length; i++) { const px = X(t[i]), py = Y(c.y[i]); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  }
  g.restore(); g.setLineDash([]);
  let ly = T + 16;
  for (const c of curves) {
    if (!c.label) continue;
    g.strokeStyle = c.color; g.lineWidth = c.width || 2.4; g.setLineDash(c.dash || []);
    line(L + pw - 150, ly - 4, L + pw - 126, ly - 4); g.setLineDash([]);
    g.textAlign = 'left'; g.fillStyle = fg; g.fillText(c.label, L + pw - 120, ly); ly += 18;
  }
}
"""

# ╔═╡ 7fc89ab1-b92f-4e3e-99c2-be20e6655369
@htl("""
<div class="stepx">
  <style>
    .stepx { font-family: system-ui, sans-serif; }
    .stepx .ctl { display: grid; grid-template-columns: max-content 1fr 4.5em; gap: .4em .8em; align-items: center; margin-bottom: .6em; }
    .stepx input[type=range] { width: 100%; }
    .stepx output { font-weight: 600; font-variant-numeric: tabular-nums; }
    .stepx canvas { width: 100%; height: 320px; display: block; color: inherit; }
    .stepx table { margin-top: .6em; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    .stepx td { padding: .2em 1em .2em 0; }
    .stepx td:first-child { opacity: .75; }
  </style>
  <div class="ctl">
    <label for="sx-k">Gain K</label><input id="sx-k" class="k" type="range" min="0" max="$(length(Ks)-1)" step="1" value="1"><output class="kv"></output>
    <label for="sx-z">Damping ratio ζ</label><input id="sx-z" class="z" type="range" min="0" max="$(length(ζs)-1)" step="1" value="4"><output class="zv"></output>
  </div>
  <canvas></canvas>
  <table><tbody>
    <tr><td>Type</td><td class="o-kind"></td></tr>
    <tr><td>Closed-loop poles</td><td class="o-poles"></td></tr>
    <tr><td>Overshoot</td><td class="o-mp"></td></tr>
    <tr><td>Peak time</td><td class="o-tp"></td></tr>
    <tr><td>Rise time (10–90 %)</td><td class="o-tr"></td></tr>
    <tr><td>Settling time (2 %)</td><td class="o-ts"></td></tr>
    <tr><td>Final value</td><td class="o-fv"></td></tr>
  </tbody></table>
</div>
<script>
$(HypertextLiteral.JavaScript(PLOT_JS))
const box = currentScript.previousElementSibling;
const t = $(collect(t_grid));
const Ks = $(Ks), zs = $(ζs), grid = $(grid);
const iCrit = zs.indexOf(1);
const kIn = box.querySelector('.k'), zIn = box.querySelector('.z'), cv = box.querySelector('canvas');
const q = s => box.querySelector(s);
const fmt = (v, u) => v == null ? '—' : v + u;   // Julia's nothing arrives as null or undefined
function update() {
  const i = +kIn.value, j = +zIn.value, K = Ks[i], d = grid[i][j];
  q('.kv').textContent = K; q('.zv').textContent = zs[j];
  let ymax = 0;
  for (const r of grid[i]) for (const v of r.y) ymax = Math.max(ymax, v);
  const curves = [];
  if (j !== iCrit) curves.push({ y: grid[i][iCrit].y, color: 'rgba(128,128,128,0.75)', width: 1.6, dash: [6, 4], label: 'ζ = 1' });
  curves.push({ y: d.y, color: '#2f6fdb', label: 'ζ = ' + zs[j] });
  drawStep(cv, t, curves, K, ymax * 1.08);
  q('.o-kind').textContent = d.kind;
  q('.o-poles').textContent = d.poles;
  q('.o-mp').textContent = d.Mp + ' %';
  q('.o-tp').textContent = fmt(d.tp, ' s');
  q('.o-tr').textContent = fmt(d.tr, ' s');
  q('.o-ts').textContent = d.ts == null ? 'more than 8 s' : d.ts + ' s';
  q('.o-fv').textContent = K;
}
kIn.addEventListener('input', update);
zIn.addEventListener('input', update);
new ResizeObserver(update).observe(cv);
update();
</script>
""")

# ╔═╡ 2e0616ff-9761-4989-a3a9-31202c2c4750
md"""
**Things to try**

1. Keep ``K = 1`` and move ``\zeta`` from 0.1 to 0.8. What happens to the overshoot and to the settling time? Compare with ``\%OS = e^{-\zeta\pi/\sqrt{1-\zeta^2}} \times 100``.
2. Change ``K`` only. Which specifications change, and which stay the same? Why?
3. Find the ``\zeta`` that gives the shortest 2 % settling time. Is it the critically damped case?
"""

# ╔═╡ 546cf7c6-04ae-4787-a2c2-bcbb9deb3325
md"""
## Part 2 · Live Julia (needs a running notebook)

These sliders send their values to Julia, which recomputes ``G(s)`` and the step response for **any** value. In the web page they show the default values only. Press **Edit or run this notebook → binder** (top right) to make them live, or download the notebook and open it in Pluto on your computer.

Gain ``K``: $(@bind K Slider(0.1:0.1:5; default = 1, show_value = true))

Damping ratio ``\zeta``: $(@bind ζ Slider(0.0:0.05:2; default = 0.5, show_value = true))

Natural frequency ``\omega_n`` (rad/s): $(@bind ω Slider(0.5:0.5:6; default = 2, show_value = true))
"""

# ╔═╡ 380ada0b-602e-4d6c-bac1-638bf6794eff
G = second_order(K, ζ; ωn = ω)

# ╔═╡ 49d2dc54-e83f-432b-927e-77bec8069e00
begin
	t_live = 0:0.01:10
	y_live = vec(step(G, t_live).y)
	s_live = specs(y_live, t_live, K)
	@htl("""
	<canvas style="width:100%;height:300px;display:block;color:inherit"></canvas>
	<script>
	$(HypertextLiteral.JavaScript(PLOT_JS))
	const cv = currentScript.previousElementSibling;
	const draw = () => drawStep(cv, $(collect(t_live)), [{ y: $(y_live), color: '#2f6fdb', label: 'Julia step(G, t)' }], $(K), Math.max(...$(y_live), $(K)) * 1.1);
	new ResizeObserver(draw).observe(cv);
	draw();
	</script>
	""")
end

# ╔═╡ fb10251c-5c48-4ccf-a05b-e0a51e3df5b9
md"""
| | value |
|:--|:--|
| Type | $(damping_type(ζ)) |
| Poles | $(polestring(G)) |
| Overshoot | $(s_live.Mp) % |
| Peak time | $(something(s_live.tp, "—")) s |
| Rise time | $(something(s_live.tr, "—")) s |
| Settling time (2 %) | $(something(s_live.ts, "more than 10")) s |
"""

# ╔═╡ bc272557-508a-4394-a2a0-60fa7d8001d2
md"""
---
*Built with Pluto.jl and ControlSystemsBase.jl. Part 1 data was computed by Julia when the website was published. Back to the [course page](https://gurusaravana.github.io/courses/control-system-engineering/pluto-notebooks.html).*
"""

# ╔═╡ Cell order:
# ╟─21d05a40-7ab3-4e0c-84b6-be42711b86f1
# ╠═e95c9fbe-159a-4739-8351-10cb6e5818a4
# ╟─7fb0afb2-0e2b-4857-8a02-49df5885840c
# ╠═40f13ece-2e50-4232-9e2c-3bedf35c9ea9
# ╠═ca8f04eb-eba6-4b54-b1f9-7ab4ca5e7727
# ╠═660742f8-6d16-416f-8cae-63710b7da678
# ╟─8bcd1e3a-8329-4b42-8af0-239f7ba0d34f
# ╠═4555a7b8-2949-4a04-84e8-4e966944d4fe
# ╠═2464acbe-b042-4b8f-9049-9eb98e27c005
# ╠═8475e393-ab33-4248-a034-744774b8fbf1
# ╟─7b07bd6b-17fc-47aa-a769-9f786a36f707
# ╟─9f1ec6fd-6107-4168-8f9c-9d107d3ce3f3
# ╟─1ca55cd6-203d-484e-be6d-1e79726acb1e
# ╟─7fc89ab1-b92f-4e3e-99c2-be20e6655369
# ╟─2e0616ff-9761-4989-a3a9-31202c2c4750
# ╟─546cf7c6-04ae-4787-a2c2-bcbb9deb3325
# ╠═380ada0b-602e-4d6c-bac1-638bf6794eff
# ╠═49d2dc54-e83f-432b-927e-77bec8069e00
# ╟─fb10251c-5c48-4ccf-a05b-e0a51e3df5b9
# ╟─bc272557-508a-4394-a2a0-60fa7d8001d2
