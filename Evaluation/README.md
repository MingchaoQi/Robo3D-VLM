# Robo3D-Bench evaluation

Robo3D-Bench Core v2 evaluates 3D pointing and trajectory prediction from an RGB image, an aligned point cloud, and a language instruction. This directory contains the CPU evaluators used with the [public benchmark release](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench).

| Task | Dev | Test | Prediction |
| --- | ---: | ---: | --- |
| Robo3D-Point (Robo3D-P) | 200 | 800 | One 3D point per question |
| Robo3D-Trace | 120 | 600 | An ordered object or end-effector trajectory |

## Prepare the data

Run the following commands from the repository root with Python 3.10 or later. The download includes the RGB images, point clouds, and scoring references for both tasks. Restoration verifies the reconstructed files against the published SHA-256 checksums.

```bash
cd Evaluation
python -m pip install -r requirements.txt 'huggingface_hub>=1.0'
hf download MingchaoQi/Robo3D_Bench --repo-type dataset \
  --revision 50e708056cd369e24458841938bbb60cd172ba86 \
  --include 'parquet/*' 'metadata/*' --local-dir dataset
python restore.py --source dataset --group both --output data/core_v2
```

## Prepare predictions

Use the task's `test_inputs.jsonl` to run your model. Keep the original question IDs and write one JSON object per line. For example, a point prediction in meters in the initial OpenCV camera frame (X right, Y down, Z forward) is encoded as follows.

```json
{"id":"<question-id>","coordinate_space":"camera_xyz","points":[[0.02,-0.10,0.65]],"status":"ok"}
```

For Trace, put the ordered waypoints in the same `points` array. For a native model answer, use the `text` field with `coordinate_space` set to `bbox_uvz` and the sample's input-side scene transform. Use the image, point cloud, and prompt for inference. Keep scoring references separate.

## Score predictions

Run these commands from `Evaluation/` with your prediction files.

```bash
python -m bench.evaluate_core --data data/core_v2/point --split test \
  --predictions point_predictions.jsonl --output results/point

python -m bench.trace_variable --data data/core_v2/trace \
  --predictions trace_predictions.jsonl --output results/trace_variable
```

**Point.** The scorer reports agreement at 1, 2, 5, and 10 cm. Object grounding checks the target oriented box and image projection. Functional grounding and placement check the annotated surface and projection. Spatial-reference questions measure distance to annotated positive examples, which cover only part of the valid region.

**Trace.** The variable-length protocol accepts 2–256 predicted points. It computes 3D RMSE and per-coordinate MAE after independently resampling both trajectories to 64 points by arc length. It computes discrete Fréchet distance (DFD) on the original point sequences. Report the valid-output rate alongside errors in centimeters. Each scorer writes an aggregate `report.json` and a `per_question.jsonl` breakdown.

For a comparison under the original eight-waypoint protocol, use the frozen scorer and its optional DFD supplement with the same prediction file.

```bash
python -m bench.evaluate_core --data data/core_v2/trace --split test \
  --predictions trace_predictions.jsonl --output results/trace_fixed8
python -m bench.trace_dfd --data data/core_v2/trace \
  --predictions trace_predictions.jsonl --base-scoring results/trace_fixed8 \
  --output results/trace_fixed8_dfd
```
