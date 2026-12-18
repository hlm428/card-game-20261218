import marimo

__generated_with = "0.19.0"
app = marimo.App(width="medium")


@app.cell
def _():
    import marimo as mo
    mo.md(
        """
        # AI Video Pipeline Demo

        A small interactive notebook by an independent developer exploring
        GPU-accelerated AI video tooling: frame sampling, prompt planning,
        and inference-time estimation for text-to-video experiments.
        """
    )
    return (mo,)


@app.cell
def _(mo):
    duration = mo.ui.slider(2, 30, value=8, label="Video duration (seconds)")
    fps = mo.ui.slider(8, 30, value=16, label="Frames per second")
    mo.hstack([duration, fps])
    return duration, fps


@app.cell
def _(duration, fps, mo):
    frames = duration.value * fps.value
    # Rough planning estimate for diffusion video inference on a large-VRAM GPU
    est_seconds = frames * 1.8
    mo.md(
        f"""
        - Total frames: **{frames}**
        - Estimated inference time: **{est_seconds:.0f} s** ({est_seconds/60:.1f} min)
        - Why GPU: 96GB VRAM allows larger batch sizes and longer clips
          without tiling, which is the bottleneck on a 6GB laptop GPU.
        """
    )
    return


if __name__ == "__main__":
    app.run()
