<h1 align="center">Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation</h1>

<h4 align="center">From pixels to metric 3D space — grounding the full chain of embodied reasoning for zero-shot robotic manipulation</h4>

<p align="center">
  <b>Mingchao Qi<sup>*</sup>, Zihao Liu<sup>*</sup>, Yuanjin Li, Jie Li, Yuebo Meng, Xing Liu, Zhengxiong Liu, Panfeng Huang</b><br>
  <sub><sup>*</sup> Equal contribution</sub>
</p>

<p align="center">
  <a href="https://arxiv.org/abs/2611.38702"><img src="https://img.shields.io/badge/arXiv-2611.38702-b31b1b.svg" alt="arXiv"></a>
  &nbsp;
  <a href="https://mingchaoqi.github.io/Robo3D-VLM/"><img src="https://img.shields.io/badge/%F0%9F%8F%A0%20Project-Homepage-0284c7.svg" alt="Project Homepage"></a>
  &nbsp;
  <a href="https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench"><img src="https://img.shields.io/badge/%F0%9F%A4%97%20Benchmark-Robo3D--Bench-10b981.svg" alt="Robo3D-Bench"></a>
  &nbsp;
  <a href="#-model-zoo-dataset--benchmark"><img src="https://img.shields.io/badge/%F0%9F%A4%97%20Dataset-Robo3D--3M%20(Soon)-f59e0b.svg" alt="Robo3D-3M"></a>
  &nbsp;
  <a href="#-model-zoo-dataset--benchmark"><img src="https://img.shields.io/badge/%F0%9F%A4%97%20Weights-Stay%20Tuned-eab308.svg" alt="Weights"></a>
</p>

<div align="center">
  <img src="assets/overview.png" width="100%" alt="Overview of Robo3D-VLM">
</div>

---

## 🔥 Updates

- **[2026-12]** 🚀 Released **Robo3D-Bench (Core v2)** on [Hugging Face](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench) together with the full CPU [evaluation suite](Evaluation/README.md) (320 dev + 1,400 test questions verified directly in metric 3D).
- **[2026-12]** 🌐 Launched the [Robo3D-VLM Project Page](https://mingchaoqi.github.io/Robo3D-VLM/) with interactive benchmark charts, full result tables, and 8 real-world Franka zero-shot manipulation videos.
- **[2026-11]** 📄 Released the paper on [arXiv (2611.38702)](https://arxiv.org/abs/2611.38702).

---

## 🤗 Model Zoo, Dataset & Benchmark

| Resource | Status | Link | Description |
| :--- | :---: | :---: | :--- |
| **Robo3D-Bench (Core v2)** | ✅ Released | [Hugging Face](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench) · [Eval Code](Evaluation/README.md) | 320 dev + 1,400 test 3D-verified questions (**Robo3D-P** & **Robo3D-T**) distributed as self-contained Parquet shards. |
| **Robo3D-3M** | 🔜 Coming Soon | Stay tuned | Large-scale 3D embodied reasoning dataset (**3M+ SFT** + **260K RFT** problems across 9 sources with re-annotated metric geometry). |
| **Robo3D-VLM-7B** | 🔜 Coming Soon | Stay tuned | 7B 3D-aware VLM built on Qwen2.5-VL-7B-Instruct with pixel-aligned 3D visual encoding and 3D-rewarded GRPO. |

---

## 🔍 Evaluation for Robo3D-Bench

The public **Core v2** release has **320 development questions and 1,400 test questions**. Each example includes an instruction, RGB image, aligned point cloud, and camera metadata. Choose the task that matches your model's output:

| Task | Dev | Test | What the model predicts | What the evaluator measures |
| :--- | ---: | ---: | :--- | :--- |
| **Robo3D-P · Point** | 200 | 800 | One 3D point on a referred object, functional part, or placement surface, or at a location described by a spatial relation | Agreement with the 3D target at 1, 2, 5, and 10 cm |
| **Robo3D-T · Trace** | 120 | 600 | An ordered 3D trajectory for the manipulated object or robot end effector | 3D RMSE, coordinate-wise MAE, and discrete Fréchet distance (DFD), in cm |

RGB images, point clouds, and scoring references are distributed as self-contained Parquet shards on [Hugging Face](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench). See the [evaluation guide](Evaluation/README.md) for the full split composition, prediction format, and scoring protocols.

### 1. Install the CPU scorer and restore the benchmark

Run the following in a Python 3.10+ environment:

```bash
git clone https://github.com/MingchaoQi/Robo3D-VLM.git
cd Robo3D-VLM/Evaluation
python -m pip install -r requirements.txt 'huggingface_hub>=1.0'
hf download MingchaoQi/Robo3D_Bench --repo-type dataset \
  --revision 50e708056cd369e24458841938bbb60cd172ba86 \
  --include 'parquet/*' 'metadata/*' --local-dir dataset
python restore.py --source dataset --group both --output data/core_v2
```

### 2. Generate predictions

Run your model on `test_inputs.jsonl` under `data/core_v2/point/` or `data/core_v2/trace/`. Write one JSONL record per question with its original ID, coordinate convention, and predicted 3D point or waypoints. See the [prediction examples](Evaluation/README.md#prepare-predictions).

### 3. Score the predictions

From `Evaluation/`, run the command for your task:

```bash
# Robo3D-P (Point)
python -m bench.evaluate_core --data data/core_v2/point --split test \
  --predictions point_predictions.jsonl --output results/point

# Robo3D-T (Trace, variable-length 2–256 waypoints)
python -m bench.trace_variable --data data/core_v2/trace \
  --predictions trace_predictions.jsonl --output results/trace_variable
```

Open `report.json` in the chosen output directory for aggregate scores and `per_question.jsonl` for individual results. Report trajectory errors together with output validity. For the frozen eight-waypoint protocol and DFD supplement, see the [scoring guide](Evaluation/README.md#score-predictions).

---

## 🧭 Overview

### Robo3D-VLM: Grounding the Full Chain of Embodied Reasoning in 3D

**Robo3D-VLM** is a 7B 3D-aware vision-language model for generalizable robotic manipulation. Given an RGB image, its aligned point map, and a task instruction, it grounds every step of the embodied reasoning chain in metric 3D space:
1. **3D-SU (3D Spatial Understanding)**: Localizes objects as camera-frame 3D bounding boxes and reasons over metric direction, distance, and size.
2. **3D-REG (3D Referring Expression Grounding)**: Resolves referring expressions to 3D points within the referred object's oriented 3D bounding box.
3. **3D-OFG (3D Object Functional Grounding)**: Identifies visible functional contact surfaces (e.g., handles) from intended use.
4. **3D-RRG (3D Region Referring Grounding)**: Predicts metric 3D placement points in free space or relational regions above support surfaces.
5. **3D-TG (3D Trace Generation)**: Produces ordered 3D waypoints for both **object-centric** and **end-effector** trajectories.

It injects pixel-aligned 3D coordinate embeddings directly into visual tokens without adding extra tokens or inference overhead. Two-stage supervised fine-tuning (SFT) equips the model with 3D spatial understanding, followed by GRPO reinforcement fine-tuning (RFT) with modular rewards computed directly in 3D.

### Robo3D-3M Dataset & Automated Pipelines

To support training across general, indoor, and tabletop manipulation scenes, we construct **Robo3D-3M** with over **3M SFT samples** and **260K RFT problems** lifted into a shared metric 3D camera frame, including real-robot geometry re-annotation (**FoundationStereo** metric depth + **VGGT** pose initialization + **robot-depth refinement**).

<div align="center">
  <img src="assets/dataset.png" width="100%" alt="Overview of Robo3D-3M Dataset and Pipelines">
</div>

---

## 📊 Key Results

| Benchmark / Setting | Metric | Best Baseline | **Robo3D-VLM (Ours)** | Gain |
| :--- | :--- | :---: | :---: | :---: |
| **Spatial Understanding** (6 benchmarks, 13 metrics) | Avg. Rank ↓ | 3.2 (GPT-5.6 Sol) | **1.9** | **Best overall** |
| **Robo3D-P** (Direct 3D Pointing, < 5 cm) | Success Rate ↑ | 9.1% (GPT-5.6 Sol) | **72.0%** | **+62.9 pts** |
| **Robo3D-T** (3D Object & EE Trajectories) | RMSE / DFD ↓ | 18.10 / 25.70 cm | **9.65 / 14.52 cm** | **−47% / −44%** |
| **SimplerEnv WidowX** (Visual Matching, Zero-Shot) | Avg. SR ↑ | 62.0% (GR00T-N1.5) | **88.4%** | **+26.4 pts** |
| **SimplerEnv Google Robot** (Variant Agg., Zero-Shot) | Avg. SR ↑ | 72.5% (GR00T-N1.6) | **78.2%** | **+5.7 pts** |
| **Real-World Franka** (5 Unseen Tasks, Zero-Shot) | Avg. SR ↑ | 50.0% (Embodied-R1) | **88.0%** | **+38.0 pts** |

<div align="center">
  <img src="assets/visualization.png" width="92%" alt="Qualitative comparison on Robo3D-Bench">
</div>

> See the [project page](https://mingchaoqi.github.io/Robo3D-VLM/) for complete benchmark tables, interactive charts, and all **8 real-world Franka manipulation demos** (including long-horizon and contact-rich tasks).

---

## ✅ Release Checklist

- [x] Paper on [arXiv](https://arxiv.org/abs/2611.38702)
- [x] Project Page: [https://mingchaoqi.github.io/Robo3D-VLM/](https://mingchaoqi.github.io/Robo3D-VLM/)
- [x] Benchmark on Hugging Face: [MingchaoQi/Robo3D_Bench](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench)
- [x] [Robo3D-Bench Core v2 evaluation code and instructions](Evaluation/README.md)
- [ ] Training & Inference Code
- [ ] Model Checkpoints & Robo3D-3M Dataset

---

## 🙏 Acknowledgment

- Our codebase and data pipelines build upon [Qwen2.5-VL](https://github.com/QwenLM/Qwen2.5-VL), [MoGe](https://github.com/microsoft/MoGe), [FoundationStereo](https://github.com/NVlabs/FoundationStereo), [VGGT](https://github.com/facebookresearch/vggt), [Grounded-SAM](https://github.com/IDEA-Research/Grounded-Segment-Anything), [SAM 2](https://github.com/facebookresearch/sam2), [AnyGrasp](https://github.com/graspnet/anygrasp_sdk), and [cuRobo](https://github.com/NVlabs/curobo).
- We gratefully acknowledge the open-source datasets that enabled Robo3D-3M: [OpenImages](https://storage.googleapis.com/openimages/web/index.html), [Objects365](https://www.objects365.org/), [CA-1M](https://github.com/apple/ml-cubifyanything), [ScanNet](http://www.scan-net.org/), [DROID](https://droid-dataset.github.io/), [BridgeData V2](https://rail-berkeley.github.io/bridgedata/), [Galaxea Open-World](https://github.com/OpenGalaxea/Galaxea-Open-World), [AgiBot World](https://huggingface.co/datasets/agibot-world/AgiBotWorld-Beta), [RoboTwin 2.0](https://github.com/robotwin-Platform/robotwin), [HANDAL](https://github.com/NVlabs/HANDAL), [RoboRefIt](https://github.com/luuyi/RoboRefIt), and [RoboPoint](https://robo-point.github.io/).

---

## 📑 Citation

If you find **Robo3D-VLM**, **Robo3D-3M**, or **Robo3D-Bench** useful for your research, please consider citing:

```bibtex
@article{qi2026robo3dvlm,
  title   = {Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation},
  author  = {Qi, Mingchao and Liu, Zihao and Li, Yuanjin and Li, Jie and Meng, Yuebo and Liu, Xing and Liu, Zhengxiong and Huang, Panfeng},
  journal = {arXiv preprint arXiv:2611.38702},
  year    = {2026}
}
```
