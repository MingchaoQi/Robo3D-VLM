"""Additive variable-length trace protocol: Arc64 RMSE/MAE and raw-point DFD."""
import argparse
import json
from collections import defaultdict
from pathlib import Path
import numpy as np
from .io import ROOT, indexed, read_jsonl, sha256, write_json, write_jsonl
from .scoring import decode_prediction
from .core_metrics import trajectory_errors
from .evaluate_core import cluster_ci, mean_or_none, TRACE_TASKS
from .trace_dfd import discrete_frechet_xyz


def summary(rows):
    out=dict(n=len(rows),valid=sum(x['valid'] for x in rows),
             valid_pct=100*sum(x['valid'] for x in rows)/len(rows))
    for metric in ['rmse','mae','dfd']:
        values=[r[metric+'_m'] for r in rows if r['valid']]
        out[metric+'_cm_valid_mean']=100*float(np.mean(values)) if values else None
        out[metric+'_cm_valid_median']=100*float(np.median(values)) if values else None
        out[metric+'_cm_valid_cluster_ci95']=cluster_ci(rows,metric+'_m',100)
    return out


def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ['data','predictions','output']:
        p.add_argument('--'+name,type=Path,required=True)
    args=p.parse_args()
    manifest=json.loads((args.data/'manifest.json').read_text())
    checksums=json.loads((args.data/'checksums.json').read_text())
    assert manifest['version']=='robo3d-core-v2' and manifest['benchmark']=='trace'
    for name in ['manifest.json','test_inputs.jsonl','test_gold.jsonl']:
        assert sha256(args.data/name)==checksums[name]
    for name,h in manifest['scoring_code_sha256'].items():
        assert sha256(ROOT/'bench'/name)==h
    samples=indexed(read_jsonl(args.data/'test_inputs.jsonl'))
    gold=indexed(read_jsonl(args.data/'test_gold.jsonl'))
    predictions=indexed(read_jsonl(args.predictions))
    assert samples.keys()==gold.keys()==predictions.keys()
    rows=[]
    for qid,sample in samples.items():
        path=gold[qid]['judge'];assert sha256(args.data/path)==checksums[path]
        ref=np.asarray(json.loads((args.data/path).read_text())['reference_xyz'],float)
        assert ref.shape==(8,3) and np.isfinite(ref).all() and (ref[:,2]>0).all()
        row={k:sample[k] for k in ['id','task','source','label_tier','group_id']}
        row.update(valid=False,rmse_m=None,mae_m=None,dfd_m=None)
        try:
            pred=decode_prediction(predictions[qid],dict(sample,expected_points=None))
            if not 2<=len(pred)<=256:
                raise ValueError('Expected 2..256 points')
        except (ValueError,TypeError,KeyError,OverflowError) as e:
            row['invalid_reason']=predictions[qid].get('invalid_reason',str(e))
        else:
            row.update(valid=True,point_count=len(pred),**trajectory_errors(pred,ref),
                       dfd_m=discrete_frechet_xyz(pred,ref))
        rows.append(row)
    groups,tasks=defaultdict(list),defaultdict(list)
    for row in rows:
        groups[(row['task'],row['source'],row['label_tier'])].append(row)
        tasks[row['task']].append(row)
    buckets=[dict(task=t,source=s,label_tier=l,**summary(rs)) for (t,s,l),rs in sorted(groups.items())]
    task_reports=[]
    for task,rs in sorted(tasks.items()):
        sources=defaultdict(list)
        for row in rs:sources[row['source']].append(row)
        source_stats=[summary(v) for v in sources.values()]
        task_reports.append(dict(task=task,**summary(rs),**{
            k+'_cm_source_macro_valid_mean':mean_or_none([s[k+'_cm_valid_mean'] for s in source_stats])
            for k in ['rmse','mae','dfd']}))
    by_task={r['task']:r for r in task_reports}
    report=dict(complete=True,protocol='robo3d-core-v2+variable-trace-v1',expected=len(samples),
        attempted=len(rows),invalid_count=sum(not r['valid'] for r in rows),buckets=buckets,tasks=task_reports,
        allowed_prediction_points=[2,256],reference_points=8,units='cm',
        rmse_mae_alignment='independent_3d_arc_length_64',dfd_alignment='original_predicted_and_reference_points_no_resampling',
        ranking_note='Valid-only distances; invalids are not zero error. Report validity. All-invalid source makes macro undefined.',
        predictions_sha256=sha256(args.predictions),manifest_sha256=sha256(args.data/'manifest.json'),
        extension_code_sha256=sha256(Path(__file__)),dfd_code_sha256=sha256(ROOT/'bench/trace_dfd.py'),
        **{k+'_cm_task_source_macro_valid_mean':mean_or_none([
            by_task.get(t,{}).get(k+'_cm_source_macro_valid_mean') for t in TRACE_TASKS]) for k in ['rmse','mae','dfd']})
    write_json(args.output/'report.json',report);write_jsonl(args.output/'per_question.jsonl',rows)
    print(json.dumps({k:v for k,v in report.items() if k.endswith('macro_valid_mean') or k in ['expected','invalid_count']}))


if __name__=='__main__':main()
