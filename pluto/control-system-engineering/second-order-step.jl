### A Pluto.jl notebook ###
# v1.1.2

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

# ╔═╡ e95c9fbe-159a-4739-8351-10cb6e5818a4
using ControlSystemsBase, PlutoUI, HypertextLiteral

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

# ╔═╡ 00000000-0000-0000-0000-000000000001
PLUTO_PROJECT_TOML_CONTENTS = """
[deps]
ControlSystemsBase = "aaaaaaaa-a6ca-5380-bf3e-84a91bcd477e"
HypertextLiteral = "ac1192a8-f4b3-4bfe-ba22-af5b92cd3ab2"
PlutoUI = "7f904dfe-b85e-4ff6-b463-dae2292396a8"

[compat]
ControlSystemsBase = "~1.25.7"
HypertextLiteral = "~1.0.0"
PlutoUI = "~0.7.84"
"""

# ╔═╡ 00000000-0000-0000-0000-000000000002
PLUTO_MANIFEST_TOML_CONTENTS = """
# This file is machine-generated - editing it directly is not advised

julia_version = "1.13.6"
manifest_format = "2.1"
project_hash = "ff9ea7e6dc7e08910b0c560e551a16c637f15cfe"

[[deps.AbstractPlutoDingetjes]]
git-tree-sha1 = "e71ee7b4aa06b045259a7d6101e1cb45ad140bce"
registries = "General"
uuid = "6e696c72-6542-2067-7265-42206c756150"
version = "1.4.1"

[[deps.ArgTools]]
uuid = "0dad84c5-d112-42e6-8d28-ef12dabb789f"
version = "1.1.2"

[[deps.Artifacts]]
uuid = "56f22d72-fd6d-98f1-02f0-08ddc0907c33"
version = "1.11.0"

[[deps.Base64]]
uuid = "2a0f44e3-6c83-55bd-87e4-b1978d98bd5f"
version = "1.11.0"

[[deps.ColorTypes]]
deps = ["FixedPointNumbers", "Random"]
git-tree-sha1 = "af523e59de94de05b9b367a2ca4d63233aacd222"
registries = "General"
uuid = "3da002f7-5984-5a60-b8a6-cbb66c0b333f"
version = "0.12.5"
weakdeps = ["StyledStrings"]

    [deps.ColorTypes.extensions]
    StyledStringsExt = "StyledStrings"

[[deps.CommonSubexpressions]]
deps = ["MacroTools"]
git-tree-sha1 = "cda2cfaebb4be89c9084adaca7dd7333369715c5"
registries = "General"
uuid = "bbf7d656-a473-5ed7-a52c-81e309532950"
version = "0.3.1"

[[deps.CompilerSupportLibraries_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "e66e0078-7015-5450-92f7-15fbd957f2ae"
version = "1.5.5+2"

[[deps.ConstructionBase]]
git-tree-sha1 = "b1bc10667320dd5367aff450a992c951ea38fbbc"
registries = "General"
uuid = "187b0558-2788-49d3-abe0-74a17ed4e7c9"
version = "1.6.1"

    [deps.ConstructionBase.extensions]
    ConstructionBaseIntervalSetsExt = "IntervalSets"
    ConstructionBaseLinearAlgebraExt = "LinearAlgebra"
    ConstructionBaseStaticArraysExt = "StaticArrays"

    [deps.ConstructionBase.weakdeps]
    IntervalSets = "8197267c-284f-5f27-9208-e0e47529a953"
    LinearAlgebra = "37e2e46d-f89d-539d-b4ee-838fcccc9c8e"
    StaticArrays = "90137ffa-7385-5640-81b9-e52037218182"

[[deps.ControlSystemsBase]]
deps = ["ForwardDiff", "Hungarian", "LinearAlgebra", "MacroTools", "MatrixEquations", "MatrixPencils", "Polynomials", "PrecompileTools", "Printf", "Random", "RecipesBase", "StaticArraysCore", "UUIDs"]
git-tree-sha1 = "b8468979616528736583e11167be11bbd802fc38"
registries = "General"
uuid = "aaaaaaaa-a6ca-5380-bf3e-84a91bcd477e"
version = "1.25.7"

    [deps.ControlSystemsBase.extensions]
    ControlSystemsBaseDSPExt = ["DSP"]
    ControlSystemsBaseImplicitDifferentiationExt = ["ImplicitDifferentiation", "ComponentArrays"]
    ControlSystemsBaseMakieExt = ["Makie"]

    [deps.ControlSystemsBase.weakdeps]
    ComponentArrays = "b0b7db55-cfe3-40fc-9ded-d10e2dbeff66"
    DSP = "717857b8-e6f2-59f4-9121-6e50c889abd2"
    ImplicitDifferentiation = "57b37032-215b-411a-8a7c-41a003a55207"
    Makie = "ee78f7c6-11fb-53f2-987a-cfe4a2b5a57a"

[[deps.Dates]]
deps = ["Printf"]
uuid = "ade2ca70-3891-5945-98fb-dc099432e06a"
version = "1.11.0"

[[deps.DiffResults]]
deps = ["StaticArraysCore"]
git-tree-sha1 = "782dd5f4561f5d267313f23853baaaa4c52ea621"
registries = "General"
uuid = "163ba53b-c6d8-5494-b064-1a9d43ac40c5"
version = "1.1.0"

[[deps.DiffRules]]
deps = ["IrrationalConstants", "LogExpFunctions", "NaNMath", "Random", "SpecialFunctions"]
git-tree-sha1 = "b01a2fc5a3eded561ebf5c48d1ba002e229757e5"
registries = "General"
uuid = "b552c78f-8df3-52c6-915a-8e097449b14b"
version = "1.18.1"

[[deps.DocStringExtensions]]
git-tree-sha1 = "38ef52f18cbdfa783ec6c25acc23fb1e8525ec16"
registries = "General"
uuid = "ffbed154-4ef7-542d-bbb7-c09d3a79fcae"
version = "0.10.2"

[[deps.Downloads]]
deps = ["ArgTools", "FileWatching", "LibCURL", "NetworkOptions"]
uuid = "f43a241f-c20a-4ad4-852c-f6b1247861c6"
version = "1.7.1"

[[deps.FileWatching]]
uuid = "7b1f6079-737a-58dc-b8bc-7a2ca5c1b5ee"
version = "1.11.0"

[[deps.FixedPointNumbers]]
deps = ["Random", "Statistics"]
git-tree-sha1 = "59af96b98217c6ef4ae0dfe065ac7c20831d1a84"
registries = "General"
uuid = "53c48c17-4a7d-5ca2-90c5-79b7896eea93"
version = "0.8.6"

[[deps.ForwardDiff]]
deps = ["CommonSubexpressions", "DiffResults", "DiffRules", "LinearAlgebra", "LogExpFunctions", "NaNMath", "Preferences", "Printf", "Random", "SpecialFunctions"]
git-tree-sha1 = "ba05449e1d19e1ddcfcaa9aa9e2831a47e730d10"
registries = "General"
uuid = "f6369f11-7733-5829-9624-2563aa707210"
version = "1.5.1"

    [deps.ForwardDiff.extensions]
    ForwardDiffStaticArraysExt = "StaticArrays"

    [deps.ForwardDiff.weakdeps]
    StaticArrays = "90137ffa-7385-5640-81b9-e52037218182"

[[deps.Future]]
deps = ["Random"]
uuid = "9fa8497b-333b-5362-9e8d-4d0656e87820"
version = "1.11.0"

[[deps.Hungarian]]
deps = ["LinearAlgebra", "SparseArrays"]
git-tree-sha1 = "4f84db415ccb0ea750b10738bfecdd55388fd1b6"
registries = "General"
uuid = "e91730f6-4275-51fb-a7a0-7064cfbd3b39"
version = "0.7.0"

[[deps.Hyperscript]]
deps = ["Test"]
git-tree-sha1 = "179267cfa5e712760cd43dcae385d7ea90cc25a4"
registries = "General"
uuid = "47d2ed2b-36de-50cf-bf87-49c2cf4b8b91"
version = "0.0.5"

[[deps.HypertextLiteral]]
deps = ["Tricks"]
git-tree-sha1 = "d1a86724f81bcd184a38fd284ce183ec067d71a0"
registries = "General"
uuid = "ac1192a8-f4b3-4bfe-ba22-af5b92cd3ab2"
version = "1.0.0"

[[deps.IOCapture]]
deps = ["Logging", "Random"]
git-tree-sha1 = "0ee181ec08df7d7c911901ea38baf16f755114dc"
registries = "General"
uuid = "b5f81e59-6552-4d32-b1f0-c071b021bf89"
version = "1.0.0"

[[deps.InteractiveUtils]]
deps = ["Markdown"]
uuid = "b77e0a4c-d291-57a0-90e8-8db25a27a240"
version = "1.11.0"

[[deps.IrrationalConstants]]
git-tree-sha1 = "d22e8bdb3f03c300a103ff23c0dd5a654c6701de"
registries = "General"
uuid = "92d709cd-6900-40b7-9082-c6be49f344b6"
version = "0.2.7"

[[deps.JLLWrappers]]
deps = ["Artifacts", "Preferences"]
git-tree-sha1 = "7204148362dafe5fe6a273f855b8ccbe4df8173e"
registries = "General"
uuid = "692b3bcd-3c85-4b1f-b108-f13ce0eb3210"
version = "1.8.0"

[[deps.JuliaSyntaxHighlighting]]
deps = ["StyledStrings"]
uuid = "ac6e5ff7-fb65-4e79-a425-ec3bc9c03011"
version = "1.12.0"

[[deps.LibCURL]]
deps = ["LibCURL_jll", "MozillaCACerts_jll"]
uuid = "b27032c2-a3e7-50c8-80cd-2d36dbcbfd21"
version = "1.0.0"

[[deps.LibCURL_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "LibSSH2_jll", "Libdl", "OpenSSL_jll", "Zlib_jll", "Zstd_jll", "nghttp2_jll"]
uuid = "deac9b47-8bc7-5906-a0fe-35ac56dc84c0"
version = "8.24.0+0"

[[deps.LibSSH2_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl", "OpenSSL_jll", "Zlib_jll"]
uuid = "29816b5a-b9ab-546f-933c-edad1886dfa8"
version = "1.11.104+0"

[[deps.Libdl]]
uuid = "8f399da3-3557-5675-b5ff-fb832c97cbdb"
version = "1.11.0"

[[deps.LinearAlgebra]]
deps = ["Libdl", "OpenBLAS_jll", "libblastrampoline_jll"]
uuid = "37e2e46d-f89d-539d-b4ee-838fcccc9c8e"
version = "1.13.0"

[[deps.LinearMaps]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "68cc46ead8b16271078f190201a979c9bea00be0"
registries = "General"
uuid = "7a12625a-238d-50fd-b39a-03d52299707e"
version = "3.11.5"

    [deps.LinearMaps.extensions]
    LinearMapsChainRulesCoreExt = "ChainRulesCore"
    LinearMapsSparseArraysExt = "SparseArrays"
    LinearMapsStatisticsExt = "Statistics"

    [deps.LinearMaps.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    SparseArrays = "2f01184e-e22b-5df5-ae63-d93ebab69eaf"
    Statistics = "10745b16-79ce-11e8-11f9-7d13ad32a3b2"

[[deps.LogExpFunctions]]
deps = ["DocStringExtensions", "IrrationalConstants", "LinearAlgebra"]
git-tree-sha1 = "52847246e86dd3dd88c39716748c57fd2bc43dce"
registries = "General"
uuid = "2ab3a3ac-af41-5b50-aa03-7779005ae688"
version = "1.0.6"

    [deps.LogExpFunctions.extensions]
    LogExpFunctionsChainRulesCoreExt = "ChainRulesCore"
    LogExpFunctionsChangesOfVariablesExt = "ChangesOfVariables"
    LogExpFunctionsInverseFunctionsExt = "InverseFunctions"

    [deps.LogExpFunctions.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    ChangesOfVariables = "9e997f8a-9a97-42d5-a9f1-ce6bfc15e2c0"
    InverseFunctions = "3587e190-3f89-42d0-90ee-14403ec27112"

[[deps.Logging]]
uuid = "56ddb016-857b-54e1-b83d-db4d58db5568"
version = "1.11.0"

[[deps.MIMEs]]
git-tree-sha1 = "c64d943587f7187e751162b3b84445bbbd79f691"
registries = "General"
uuid = "6c6e2e6c-3030-632d-7369-2d6c69616d65"
version = "1.1.0"

[[deps.MacroTools]]
git-tree-sha1 = "8411b920f59d8c0e5bab56748e0619275dc13bbb"
registries = "General"
uuid = "1914dd2f-81c6-5fcd-8719-6d5c9610ff09"
version = "0.5.17"

[[deps.Markdown]]
deps = ["Base64", "JuliaSyntaxHighlighting", "StyledStrings"]
uuid = "d6f4376e-aef5-505a-96c1-9c027394607a"
version = "1.11.0"

[[deps.MatrixEquations]]
deps = ["LinearAlgebra", "LinearMaps"]
git-tree-sha1 = "a6ab500452e8b3a2924996eaa0e0cb1cfef4b5bd"
registries = "General"
uuid = "99c1a7ee-ab34-5fd5-8076-27c950a045f4"
version = "3.0.2"

[[deps.MatrixPencils]]
deps = ["LinearAlgebra", "MatrixEquations", "Polynomials", "Random"]
git-tree-sha1 = "9e8776654f5e63d3d648b6336bd128cceef3dea7"
registries = "General"
uuid = "48965c70-4690-11ea-1f13-43a2532b2fa8"
version = "2.0.3"

[[deps.MozillaCACerts_jll]]
uuid = "14a3606d-f60d-562e-9121-12d972cd8159"
version = "2026.12.3"

[[deps.NaNMath]]
deps = ["OpenLibm_jll"]
git-tree-sha1 = "d11a866698b49e2f1e7dd718621d0fb82e338b42"
registries = "General"
uuid = "77ba4419-2d1f-58cd-9bb1-8ffee604a2e3"
version = "1.2.0"

    [deps.NaNMath.extensions]
    ChainRulesCoreExt = "ChainRulesCore"

    [deps.NaNMath.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"

[[deps.NetworkOptions]]
uuid = "ca575930-c2e3-43a9-ace4-1e988b2c1908"
version = "1.3.0"

[[deps.OpenBLAS_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl"]
uuid = "4536629a-c528-5b80-bd46-f80d51c5b363"
version = "0.3.30+1"

[[deps.OpenLibm_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl"]
uuid = "05823500-19ac-5b8b-9628-191a04bc5112"
version = "0.8.7+0"

[[deps.OpenSSL_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "458c3c95-2e84-50aa-8efc-19380b2a3a95"
version = "3.5.1001+0"

[[deps.OpenSpecFun_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "JLLWrappers", "Libdl"]
git-tree-sha1 = "1346c9208249809840c91b26703912dff463d335"
registries = "General"
uuid = "efe28fd5-8261-553b-a9e1-b2916fc3738e"
version = "0.5.6+0"

[[deps.OrderedCollections]]
git-tree-sha1 = "b079a6affebde167dad8ffe0d670b53917fbcb68"
registries = "General"
uuid = "bac558e1-5e72-5ebc-8fee-abe8a469f55d"
version = "2.0.3"

[[deps.PlutoUI]]
deps = ["AbstractPlutoDingetjes", "Base64", "ColorTypes", "Dates", "Downloads", "FixedPointNumbers", "Hyperscript", "HypertextLiteral", "IOCapture", "InteractiveUtils", "Logging", "MIMEs", "Markdown", "Random", "Reexport", "URIs", "UUIDs"]
git-tree-sha1 = "9869376035f47756b8b8e711fd0d06a06d51da6f"
registries = "General"
uuid = "7f904dfe-b85e-4ff6-b463-dae2292396a8"
version = "0.7.84"

[[deps.Polynomials]]
deps = ["LinearAlgebra", "OrderedCollections", "Setfield", "SparseArrays"]
git-tree-sha1 = "d86ea3a5364b306b8547e02741830e69c2d04448"
registries = "General"
uuid = "f27b6e38-b328-58d1-80ce-0feddd5e7a45"
version = "4.1.6"

    [deps.Polynomials.extensions]
    PolynomialsChainRulesCoreExt = "ChainRulesCore"
    PolynomialsFFTWExt = "FFTW"
    PolynomialsMakieExt = "Makie"
    PolynomialsMutableArithmeticsExt = "MutableArithmetics"
    PolynomialsRecipesBaseExt = "RecipesBase"

    [deps.Polynomials.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"
    FFTW = "7a1cc6ca-52ef-59f5-83cd-3a7055c09341"
    Makie = "ee78f7c6-11fb-53f2-987a-cfe4a2b5a57a"
    MutableArithmetics = "d8a4904e-b15c-11e9-3269-09a3773c0cb0"
    RecipesBase = "3cdcf5f2-1ef4-517c-9805-6587b60abb01"

[[deps.PrecompileTools]]
deps = ["Preferences"]
git-tree-sha1 = "1e697ad6f68af89cd3651bbe9b4a7b5d800adf5a"
registries = "General"
uuid = "aea7be01-6a6a-4083-8856-8a6e6704d82a"
version = "1.4.0"

[[deps.Preferences]]
deps = ["TOML"]
git-tree-sha1 = "aef1987d90dcc2e2cbd919ad10b2d25bcce4f418"
registries = "General"
uuid = "21216c6a-2e73-6563-6e65-726566657250"
version = "1.6.1"

[[deps.Printf]]
deps = ["Unicode"]
uuid = "de0858da-6303-5e67-8744-51eddeeeb8d7"
version = "1.11.0"

[[deps.Random]]
deps = ["SHA"]
uuid = "9a3f8284-a2c9-5f02-9a11-845980a1fd5c"
version = "1.11.0"

[[deps.RecipesBase]]
deps = ["PrecompileTools"]
git-tree-sha1 = "0c0dcffc464cda2ff33fc8ffc1dd1bdd53cd98be"
registries = "General"
uuid = "3cdcf5f2-1ef4-517c-9805-6587b60abb01"
version = "1.4.0"

[[deps.Reexport]]
git-tree-sha1 = "45e428421666073eab6f2da5c9d310d99bb12f9b"
registries = "General"
uuid = "189a3867-3050-52da-a836-e630ba90ab69"
version = "1.2.2"

[[deps.SHA]]
uuid = "ea8e919c-243c-51af-8825-aaa63cd721ce"
version = "1.0.0"

[[deps.Serialization]]
uuid = "9e88b42a-f829-5b0c-bbe9-9e923198166b"
version = "1.11.0"

[[deps.Setfield]]
deps = ["ConstructionBase", "Future", "MacroTools", "StaticArraysCore"]
git-tree-sha1 = "89880a2cca5cabc68c9023f58e544beda1d2fc1f"
registries = "General"
uuid = "efcf1570-3423-57d1-acb7-fd33fddbac46"
version = "1.2.0"

[[deps.SparseArrays]]
deps = ["Libdl", "LinearAlgebra", "Random", "Serialization", "SuiteSparse_jll"]
uuid = "2f01184e-e22b-5df5-ae63-d93ebab69eaf"
version = "1.13.0"

[[deps.SpecialFunctions]]
deps = ["IrrationalConstants", "LogExpFunctions", "OpenLibm_jll", "OpenSpecFun_jll"]
git-tree-sha1 = "d1a08b3cb5d1470a2b6dc98ba644f1436d5a740f"
registries = "General"
uuid = "276daf66-3868-5448-9aa4-cd146d93841b"
version = "2.9.2"

    [deps.SpecialFunctions.extensions]
    SpecialFunctionsChainRulesCoreExt = "ChainRulesCore"

    [deps.SpecialFunctions.weakdeps]
    ChainRulesCore = "d360d2e6-b24c-11e9-a2a3-2a2ae2dbcce4"

[[deps.StaticArraysCore]]
git-tree-sha1 = "bf7e2d0d9ed9ac2a652fd598c0f784910cc759f2"
registries = "General"
uuid = "1e83bf80-4336-4d27-bf5d-d5a4f845583c"
version = "1.4.5"

[[deps.Statistics]]
deps = ["LinearAlgebra"]
git-tree-sha1 = "e2b53ce13a53367e96601081e33d34746b571bad"
registries = "General"
uuid = "10745b16-79ce-11e8-11f9-7d13ad32a3b2"
version = "1.11.5"
weakdeps = ["SparseArrays"]

    [deps.Statistics.extensions]
    SparseArraysExt = ["SparseArrays"]

[[deps.StyledStrings]]
uuid = "f489334b-da3d-4c2e-b8f0-e476e12c162b"
version = "1.11.0"

[[deps.SuiteSparse_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl", "libblastrampoline_jll"]
uuid = "bea87d4a-7f5b-5778-9afe-8cc45184846c"
version = "7.10.1+0"

[[deps.TOML]]
deps = ["Dates"]
uuid = "fa267f1f-6049-4f14-aa54-33bafae1ed76"
version = "1.0.3"

[[deps.Test]]
deps = ["InteractiveUtils", "Logging", "Random", "Serialization"]
uuid = "8dfed614-e22c-5e08-85e1-65c5234f0b40"
version = "1.11.0"

[[deps.Tricks]]
git-tree-sha1 = "311349fd1c93a31f783f977a71e8b062a57d4101"
registries = "General"
uuid = "410a4b4d-49e4-4fbc-ab6d-cb71b17b3775"
version = "0.1.13"

[[deps.URIs]]
deps = ["Serialization"]
git-tree-sha1 = "0a90f22045ab5e6a76b04698c74588ccd96de0a8"
registries = "General"
uuid = "5c2747f8-b7ea-4ff2-ba2e-563bfd36b1d4"
version = "1.8.1"

[[deps.UUIDs]]
deps = ["Random", "SHA"]
uuid = "cf7118a7-6976-5b1a-9a39-7adc72f591a4"
version = "1.11.0"

[[deps.Unicode]]
uuid = "4ec0a83e-493e-50e2-b9ac-8f72acf5a8f5"
version = "1.11.0"

[[deps.Zlib_jll]]
deps = ["Libdl"]
uuid = "83775a58-1f1d-513f-b197-d71354ab007a"
version = "1.4.0+0"

[[deps.Zstd_jll]]
deps = ["CompilerSupportLibraries_jll", "Libdl"]
uuid = "3161d3a3-bdf6-5164-811a-617609db77b4"
version = "1.6.0+1"

[[deps.libblastrampoline_jll]]
deps = ["Artifacts", "Libdl"]
uuid = "8e850b90-86db-534c-a0d3-1478176c7d93"
version = "5.15.0+0"

[[deps.nghttp2_jll]]
deps = ["Artifacts", "CompilerSupportLibraries_jll", "Libdl"]
uuid = "8e850ede-7688-5339-a07c-302acd2aaf8d"
version = "1.72.0+0"

[registries.General]
url = "https://github.com/JuliaRegistries/General.git"
uuid = "23338594-aafe-5451-b93e-139f81909106"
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
# ╟─00000000-0000-0000-0000-000000000001
# ╟─00000000-0000-0000-0000-000000000002
