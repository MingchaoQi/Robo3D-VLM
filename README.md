<div align="center">

# Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation

**Mingchao Qi, Zihao Liu, Yuanjin Li, Jie Li, Yuebo Meng, Xing Liu, Zhengxiong Liu, Panfeng Huang**

[![Project Page](https://img.shields.io/badge/Project-Page-0284c7?style=for-the-badge)](https://mingchaoqi.github.io/Robo3D-VLM/)
[![arXiv](https://img.shields.io/badge/arXiv-2611.38702-b31b1b?style=for-the-badge)](https://arxiv.org/abs/2611.38702)
[![Robo3D-Bench](https://img.shields.io/badge/HuggingFace-Robo3D--Bench-ff9d00?style=for-the-badge)](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench)

</div>

<p align="center">
  <img src="assets/overview.png" width="95%" alt="Overview of Robo3D-VLM" />
</p>

## Overview

Robo3D-VLM is a 7B vision-language model for robotic manipulation. Given an RGB image, its aligned point map, and an instruction, the model can locate an object, identify where to grasp it, select a placement region, or trace how an object or gripper should move. It encodes 3D geometry at the corresponding image tokens. Supervised fine-tuning teaches spatial understanding, followed by GRPO with rewards computed in 3D.

The paper reports **72.0%** on Robo3D-P, with **9.1%** for the strongest reported baseline. In manipulation experiments, it reports **88.4%** on SimplerEnv WidowX (Visual Matching), **78.2%** on SimplerEnv Google Robot (Variant Aggregation), and **88.0%** across five real-world Franka tasks. See the [project page](https://mingchaoqi.github.io/Robo3D-VLM/) for the result tables and robot demonstrations.

## Robo3D-Bench

The public Core v2 release has **320 development questions and 1,400 test questions**. Each example includes an instruction, RGB image, aligned point cloud, and camera metadata. Choose the task that matches your model's output.

| Task | Dev | Test | What the model predicts | What the evaluator measures |
| --- | ---: | ---: | --- | --- |
| **Robo3D-P · Point** | 200 | 800 | One 3D point on a referred object, functional part, or placement surface, or at a location described by a spatial relation | Agreement with the 3D target at 1, 2, 5, and 10 cm |
| **Robo3D-T · Trace** | 120 | 600 | An ordered 3D trajectory for the manipulated object or robot end effector | 3D RMSE, coordinate-wise MAE, and discrete Fréchet distance (DFD), in cm |

RGB images, point clouds, and scoring references are distributed as self-contained Parquet shards on [Hugging Face](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench). The [evaluation guide](Evaluation/README.md) documents the split composition, prediction format, and scoring protocols.

## Evaluate your model

**1. Install the CPU scorer and restore the benchmark.** Run the following in a Python 3.10+ environment.

```bash
git clone https://github.com/MingchaoQi/Robo3D-VLM.git
cd Robo3D-VLM/Evaluation
python -m pip install -r requirements.txt 'huggingface_hub>=1.0'
hf download MingchaoQi/Robo3D_Bench --repo-type dataset \
  --revision 50e708056cd369e24458841938bbb60cd172ba86 \
  --include 'parquet/*' 'metadata/*' --local-dir dataset
python restore.py --source dataset --group both --output data/core_v2
```

**2. Generate predictions.** Run your model on `test_inputs.jsonl` under `data/core_v2/point/` or `data/core_v2/trace/`. Write one JSONL record per question with its original ID, the coordinate convention, and the predicted point or waypoints. See the [prediction examples](Evaluation/README.md#prepare-predictions).

**3. Score the predictions.** From `Evaluation/`, run the command for your task.

```bash
python -m bench.evaluate_core --data data/core_v2/point --split test \
  --predictions point_predictions.jsonl --output results/point

python -m bench.trace_variable --data data/core_v2/trace \
  --predictions trace_predictions.jsonl --output results/trace_variable
```

Open `report.json` in the chosen output directory for aggregate scores and `per_question.jsonl` for individual results. The Trace command accepts 2–256 predicted waypoints. Report trajectory errors together with output validity. For the frozen eight-waypoint protocol, see the [scoring guide](Evaluation/README.md#score-predictions).

## Release Checklist

- [x] Paper on [arXiv](https://arxiv.org/abs/2611.38702)
- [x] Project Page: [https://mingchaoqi.github.io/Robo3D-VLM/](https://mingchaoqi.github.io/Robo3D-VLM/)
- [x] Benchmark on Hugging Face: [MingchaoQi/Robo3D_Bench](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench)
- [x] [Robo3D-Bench evaluation code and instructions](Evaluation/README.md)
- [ ] Training & Inference Code
- [ ] Model Checkpoints & Robo3D-3M Dataset

## Citation

```bibtex
@article{qi2026robo3dvlm,
  title   = {Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation},
  author  = {Qi, Mingchao and Liu, Zihao and Li, Yuanjin and Li, Jie and Meng, Yuebo and Liu, Xing and Liu, Zhengxiong and Huang, Panfeng},
  journal = {arXiv preprint arXiv:2611.38702},
  year    = {2026}
}
```
