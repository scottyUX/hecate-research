// Text copied by the "Copy for LLM" button on /nautilus: a preamble for the model
// plus docs/NAUTILUS_GUIDE.md. Keep it in sync when that guide changes.
export const NAUTILUS_LLM_PROMPT = `You are helping a member of Nath Lab (UC Santa Cruz) run GPU work on Nautilus, the Kubernetes cluster of the National Research Platform (NRP). Use the guide below as your reference.

When you write commands or manifests:
- Use the namespace \`ucsc-nath-lab\`.
- Name resources with my name as a prefix (the guide uses \`alice\` as a placeholder). Ask for my name if you don't know it.
- Use a Job for anything over 6 hours or needing more than 2 GPUs, 32 GB RAM or 16 CPU cores. Interactive pods are deleted after 6 hours.
- Never put \`sleep\` in a Job, and never request GPUs in a Deployment.
- Keep limits within 20% of requests (simplest: equal) for CPU, memory and ephemeral storage.
- Only request standard GPUs; A100, H100, H200 and GH200 quota is 0.
- Don't install pip or conda packages onto CephFS volumes.
- Remind me to delete pods, Jobs and volumes when I'm done; a forgotten GPU pod can get the namespace banned.
- When something fails, have me run \`kubectl describe\` and check Events before guessing.
- NRP policies change; if something looks off, point me to https://nrp.ai/documentation/userdocs/start/policies/.

---

# Nautilus (NRP) Guide for Hecate

Last updated: 2026-11-29

## Overview

Our lab runs GPU jobs on Nautilus, the Kubernetes cluster of the [National Research Platform (NRP)](https://nrp.ai/documentation/). Work happens in the namespace \`ucsc-nath-lab\`. Everything is driven with \`kubectl\` from your laptop.

| Thing | Value |
| --- | --- |
| Lab namespace | \`ucsc-nath-lab\` |
| Lab group (shown by \`kubectl auth whoami\`) | \`oidcgroup:ucsc-nath-lab\` |
| Login | UCSC single sign-on (your CruzID), reached from NRP's login page |
| Pod limit | 200 pods in the namespace |
| Restricted GPUs | A100, H100, H200, GH200: quota is 0, so these need a reservation from NRP |
| Interactive pod cap | 6 hours; at most 2 GPUs, 32 GB RAM and 16 CPU cores |

Three rules matter most. Interactive pods die after 6 hours, so use Jobs for long runs. Keep requested GPUs busy, or NRP bans the namespace. Delete what you are done with.

## One-time setup

Setup takes about 10 minutes. You need to be added to the lab group first, so ask the lab admin before starting.

1. Log in at [nrp.ai](https://nrp.ai). Pick **University of California, Santa Cruz** as your institution, and you'll be sent to the UCSC login page; sign in with your CruzID. Accept the acceptable use policy.
2. Ask the lab admin to add you to \`ucsc-nath-lab\`. Once you're added, it appears on your [Namespaces page](https://nrp.ai/namespaces).
3. Install \`kubectl\` and the \`kubelogin\` plugin. It's what lets \`kubectl\` open the UCSC login in your browser; you don't configure anything in it yourself:

   \`\`\`bash
   # macOS
   brew install kubectl
   brew install int128/kubelogin/kubelogin
   # Linux / other: kubectl krew install oidc-login
   \`\`\`
4. Download your config from [nrp.ai/config](https://nrp.ai/config) and save it as \`~/.kube/config\`.
5. Set the lab namespace as your default, so you can drop \`-n\` from every command:

   \`\`\`bash
   kubectl config set-context --current --namespace=ucsc-nath-lab
   \`\`\`
6. Check that it works. The first command opens the UCSC login in your browser:

   \`\`\`bash
   kubectl auth whoami
   kubectl get pods
   \`\`\`

Your \`Groups\` list should include \`oidcgroup:ucsc-nath-lab\`. If it doesn't, you haven't been added yet. Tokens expire, and any \`kubectl\` command reopens the browser when they do.

## Viewing resources

These commands are read-only and safe to run anytime. They assume you set the default namespace in setup.

| Want to see | Command |
| --- | --- |
| Everything running in the lab | \`kubectl get pods,jobs,deployments\` |
| Who started what, and on which node | \`kubectl get pods -o wide\` |
| Why a pod is stuck or failing | \`kubectl describe pod <name>\` (read Events at the bottom) |
| A pod's output | \`kubectl logs <name>\` (add \`-f\` to follow) |
| Recent namespace events | \`kubectl get events --sort-by=.lastTimestamp\` |
| Lab quotas and usage | \`kubectl get resourcequota\` |
| Storage volumes | \`kubectl get pvc\` |
| CPU / memory in use | \`kubectl top pods\` |

For dashboards, Grafana at [grafana.nrp-nautilus.io](https://grafana.nrp-nautilus.io) shows GPU utilization per namespace and per pod. Check it to make sure your jobs actually use their GPUs.

## Finding GPUs

The lab can request about 1,000 standard GPUs across the cluster. The biggest pools are A10, RTX 3090 and RTX 2080 Ti. A100, H100, H200 and GH200 are exposed under separate resource names, and our quota for them is 0.

| GPU model (label value) | GPUs in cluster | VRAM |
| --- | --- | --- |
| \`NVIDIA-A10\` | 278 | 24 GB |
| \`NVIDIA-GeForce-RTX-3090\` | 217 | 24 GB |
| \`NVIDIA-GeForce-RTX-2080-Ti\` | 122 | 11 GB |
| \`NVIDIA-L4\` | 96 | 24 GB |
| \`NVIDIA-GeForce-GTX-1080-Ti\` | 72 | 11 GB |
| \`Tesla-V100-SXM2-32GB\` | 68 | 32 GB |
| \`NVIDIA-L40\` | 68 | 48 GB |
| \`Tesla-V100-SXM2-16GB\` | 32 | 16 GB |
| \`NVIDIA-RTX-A4000\` | 31 | 16 GB |
| \`NVIDIA-GeForce-RTX-4090\` | 20 | 24 GB |
| \`NVIDIA-L40S\` | 8 | 48 GB |

Counts are allocatable GPUs on 2026-11-29, busy or not. VRAM is the model spec.

To see the current list yourself:

\`\`\`bash
kubectl get nodes -l nvidia.com/gpu.product \\
  -o custom-columns=NODE:.metadata.name,GPU:.metadata.labels.nvidia\\.com/gpu\\.product,COUNT:.status.allocatable.nvidia\\.com/gpu
\`\`\`

The NRP [resources page](https://nrp.ai/viz/resources) shows which GPUs are free right now.

To pin a job to a model, add node affinity to the pod spec. Listing several models gets you scheduled sooner:

\`\`\`yaml
affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: nvidia.com/gpu.product
          operator: In
          values: [NVIDIA-A10, NVIDIA-GeForce-RTX-3090, NVIDIA-L40]
\`\`\`

For A100, H100 or H200 access, the lab admin has to request a [reservation](https://nrp.ai/reservations) from NRP.

## Launching tasks

Use an interactive pod to debug and a Job for real runs. Put your name in every resource name, such as \`alice-train\`, so lab members can tell whose is whose.

### Interactive GPU pod (max 6 hours)

Interactive pods are capped at 2 GPUs, 32 GB RAM and 16 CPU cores. \`sleep\` is fine here, because the pod exists so you can \`exec\` into it.

Save as \`alice-dev.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: alice-dev
spec:
  containers:
  - name: main
    image: pytorch/pytorch:latest
    command: ["sleep", "infinity"]
    resources:
      requests: {cpu: "4", memory: 16Gi, nvidia.com/gpu: 1}
      limits:   {cpu: "4", memory: 16Gi, nvidia.com/gpu: 1}
\`\`\`

Then:

\`\`\`bash
kubectl apply -f alice-dev.yaml
kubectl get pod alice-dev -w        # wait for Running, Ctrl-C to stop watching
kubectl exec -it alice-dev -- bash  # shell inside; run nvidia-smi
kubectl delete pod alice-dev        # when done
\`\`\`

### Batch Job (long runs)

A Job runs your command to completion and doesn't hit the 6-hour pod limit. Save as \`alice-train.yaml\`:

\`\`\`yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: alice-train
spec:
  backoffLimit: 0
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: main
        image: pytorch/pytorch:latest
        command: ["bash", "-c", "cd /data/project && python train.py"]
        resources:
          requests: {cpu: "8", memory: 32Gi, nvidia.com/gpu: 1}
          limits:   {cpu: "8", memory: 32Gi, nvidia.com/gpu: 1}
        volumeMounts:
        - {name: data, mountPath: /data}
      volumes:
      - name: data
        persistentVolumeClaim: {claimName: alice-data}
\`\`\`

\`\`\`bash
kubectl apply -f alice-train.yaml
kubectl logs -f job/alice-train
kubectl delete job alice-train
\`\`\`

### Persistent storage

A pod's disk is wiped when it ends. Keep datasets and checkpoints on a volume (PVC):

\`\`\`yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: alice-data
spec:
  storageClassName: rook-cephfs
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 50Gi}
\`\`\`

Check NRP's [storage docs](https://nrp.ai/documentation/userdocs/storage/ceph/) for the storage class closest to your nodes. Don't install conda or pip packages onto CephFS; install them in the container image or on the pod's local disk. Storage that isn't accessed for 6 months can be purged without notice, so keep a copy of anything you need elsewhere.

### Moving files

\`\`\`bash
kubectl cp ./code alice-dev:/data/project   # laptop -> pod
kubectl cp alice-dev:/data/out ./out        # pod -> laptop
\`\`\`

For code, \`git clone\` inside the pod is usually easier than copying.

## Stopping and cleaning up

**Do this every time you finish.** A pod you forgot holds its GPU, so nobody else can use it, and idle GPUs are the fastest way to get the whole lab namespace banned. Finished Jobs, pods and volumes also count against the lab's 200-pod quota and storage.

1. See what you have running. Your resources all start with your name:

   \`\`\`bash
   kubectl get pods,jobs,deployments,pvc | grep alice
   \`\`\`
2. Delete what you're done with:

   \`\`\`bash
   kubectl delete pod alice-dev        # interactive pod
   kubectl delete job alice-train      # Job, and the pods it created
   kubectl delete deployment alice-web # Deployment, and its pods
   \`\`\`
3. Delete volumes only once you've copied off anything you need. Deleting a PVC destroys its data:

   \`\`\`bash
   kubectl delete pvc alice-data
   \`\`\`
4. Check that nothing of yours is left:

   \`\`\`bash
   kubectl get pods,jobs,deployments,pvc | grep alice
   \`\`\`

To make Jobs clean up after themselves, add these to the Job's \`spec\`. \`activeDeadlineSeconds\` stops a runaway Job, and \`ttlSecondsAfterFinished\` deletes the Job and its pods after it ends, so read its logs before then:

\`\`\`yaml
spec:
  activeDeadlineSeconds: 172800    # stop after 48 hours, finished or not
  ttlSecondsAfterFinished: 86400   # delete 24 hours after it ends
\`\`\`

If a pod stays in \`Terminating\` for more than a few minutes, run \`kubectl delete pod <name> --grace-period=0 --force\`. Only do this for your own pods.

## Usage policies

Nautilus is shared, so NRP enforces these rules automatically. Breaking them can ban the whole lab namespace, not just you. The authoritative list is NRP's [cluster policies](https://nrp.ai/documentation/userdocs/start/policies/), which change over time.

| Rule | What it means in practice |
| --- | --- |
| Interactive pods: 6-hour cap | Pods without a controller are deleted after 6 hours, and are capped at 2 GPUs, 32 GB RAM and 16 CPU cores. Use a Job for anything longer or bigger. |
| Keep GPUs busy | Nobody else can use a GPU you hold. Keep utilization above 40%, ideally near 100%; NRP bans namespaces with under-used requests. Don't hold a GPU pod open "just in case". |
| Limits within 20% of requests | Applies to CPU, memory and ephemeral storage. Simplest: set \`limits\` equal to \`requests\`. |
| No \`sleep\` in Jobs | A Job running \`sleep infinity\`, or a script that ends in \`sleep\`, gets the namespace banned. |
| Deployments expire, and get no GPUs | Deployments are deleted after 2 weeks unless NRP grants an exception, and they can't request GPUs. |
| Clean up | Delete finished Jobs and pods. Delete PVCs you no longer need. |

If pods suddenly stop scheduling with quota errors, run \`kubectl get resourcequota\` to see which limit you hit. If it looks like a restriction on the namespace, contact NRP support in Matrix and tell the lab admin.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Browser login pops up again | Token expired | Log in again. If it fails, delete \`~/.kube/cache/oidc-login\` and retry. |
| \`Forbidden\` on every command | Not in the lab group yet, or wrong namespace | Check \`kubectl auth whoami\` and \`kubectl config get-contexts\`. |
| Pod stuck in \`Pending\` | No free GPU of that type, or quota hit | \`kubectl describe pod <name>\`, then widen your GPU list or lower the request. |
| \`exceeded quota\` | Asked for a restricted GPU (A100/H100) or over the 200-pod cap | Use a standard GPU, or clean up old pods. |
| \`OOMKilled\` | Memory limit too low | Raise \`memory\` in both \`requests\` and \`limits\`. |
| \`ImagePullBackOff\` | Typo in image name, or private image | Check the image tag. Use a public registry or add a pull secret. |
| Command hangs | Waiting on the browser login | Finish the login in the browser tab it opened. |

### Help and links

- [NRP documentation](https://nrp.ai/documentation/)
- [nrp.ai](https://nrp.ai) for your account, [namespaces](https://nrp.ai/namespaces) and [GPU availability](https://nrp.ai/viz/resources)
- [Grafana](https://grafana.nrp-nautilus.io) for GPU utilization
- [NRP Matrix chat](https://nrp.ai/contact/), where NRP admins answer support questions
`;
