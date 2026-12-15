# Runs every Pluto notebook under pluto/ and writes a web page for each one.
#
#   pluto/<course>/<name>.jl   ->   <out>/<course>/<name>.html   (the page students open)
#                                   <out>/<course>/<name>.jl     (the notebook to download, with its package versions)
#
# The publish workflow (.github/workflows/deploy.yml) runs this with Julia and copies the
# result to the website under /pluto/. You do not need to run it yourself.
# To try it on your own computer (Julia installed):
#   julia -e 'import Pkg; Pkg.activate(temp=true); Pkg.add("Pluto"); include("tools/export_pluto.jl")'
# See HOW-TO-ADD-TEACHING-CONTENT.md, section 34.

import Pluto

const SRC = "pluto"
const OUT = get(ARGS, 1, "_site/pluto")

session = Pluto.ServerSession()
session.options.server.disable_writing_notebook_files = true   # never change the files in the repository

problems = String[]
for (root, _, files) in walkdir(SRC), file in sort(files)
    endswith(file, ".jl") || continue
    path = joinpath(root, file)
    println("\n=== Running ", path)
    t0 = time()
    nb = Pluto.SessionActions.open(session, path; run_async = false)
    bad = filter(c -> c.errored, nb.cells)
    for c in bad
        push!(problems, path)
        println("::error file=$(path)::A cell failed: ", first(split(c.code, '\n')))
        println(get(c.output.body isa Dict ? c.output.body : Dict(), :msg, c.output.body))
    end
    outdir = joinpath(OUT, relpath(root, SRC))
    mkpath(outdir)
    html = joinpath(outdir, replace(file, r"\.jl$" => ".html"))
    write(html, Pluto.generate_html(nb))
    open(io -> Pluto.save_notebook(io, nb), joinpath(outdir, file), "w")
    println("    wrote ", html, " (", round(filesize(html) / 1e6; digits = 2), " MB) in ",
            round(Int, time() - t0), " s, ", length(nb.cells), " cells, ", length(bad), " failed")
    Pluto.SessionActions.shutdown(session, nb; async = false, verbose = false)
end

if !isempty(problems)
    println("\nSome notebook cells failed: ", join(unique(problems), ", "))
    exit(1)
end
println("\nAll Pluto notebooks exported to ", OUT)
