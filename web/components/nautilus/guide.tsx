import Link from "next/link";
import type { ReactNode } from "react";

import { CodeBlock } from "@/components/nautilus/code-block";
import { CopyForLlm } from "@/components/nautilus/copy-for-llm";
import { GuideNav, type NavItem } from "@/components/nautilus/guide-nav";
import { SiteShell } from "@/components/site-shell";
import { NAUTILUS_LLM_PROMPT } from "@/lib/nautilus-llm";

const nav: NavItem[] = [
  { id: "overview", label: "Overview" },
  { id: "setup", label: "One-time setup" },
  { id: "viewing", label: "Viewing resources" },
  { id: "gpus", label: "Finding GPUs" },
  {
    id: "launching",
    label: "Launching tasks",
    children: [
      { id: "interactive", label: "Interactive pod" },
      { id: "job", label: "Batch Job" },
      { id: "storage", label: "Persistent storage" },
      { id: "files", label: "Moving files" },
    ],
  },
  { id: "cleanup", label: "Stopping and cleaning up" },
  { id: "policies", label: "Usage policies" },
  { id: "troubleshooting", label: "Troubleshooting" },
  { id: "links", label: "Help and links" },
];

/* ---------- small building blocks ---------- */

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-[var(--hc-rule)] pt-10 first-of-type:border-t-0 first-of-type:pt-0">
      <h2 className="text-2xl font-bold tracking-[-0.025em] text-[var(--hc-ink)]">{title}</h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Sub({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 pt-4">
      <h3 className="text-lg font-semibold tracking-[-0.015em] text-[var(--hc-ink)]">{title}</h3>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

function P({ children }: { children: ReactNode }) {
  return <p className="leading-relaxed text-[var(--hc-body)]">{children}</p>;
}

function C({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-[#e6e3dc] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--hc-ink)]">
      {children}
    </code>
  );
}

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-[var(--hc-ink)] underline decoration-[var(--hc-accent)] decoration-1 underline-offset-[3px] hover:text-[var(--hc-accent)]"
    >
      {children}
    </a>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--hc-rule)]">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#e6e3dc]/60 text-xs font-semibold text-[var(--hc-muted)]">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--hc-rule)]">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`px-4 py-2.5 align-top leading-relaxed ${
                    j === 0 ? "font-medium text-[var(--hc-ink)]" : "text-[var(--hc-body)]"
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border-l-2 border-[var(--hc-accent)] bg-white/60 px-4 py-3 text-sm leading-relaxed text-[var(--hc-body)]">
      {children}
    </div>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--hc-ink)] font-mono text-[11px] text-white">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-3 pt-0.5 leading-relaxed text-[var(--hc-body)]">
        {children}
      </div>
    </li>
  );
}

/* ---------- manifests ---------- */

const podYaml = `apiVersion: v1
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
      limits:   {cpu: "4", memory: 16Gi, nvidia.com/gpu: 1}`;

const jobYaml = `apiVersion: batch/v1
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
        persistentVolumeClaim: {claimName: alice-data}`;

const pvcYaml = `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: alice-data
spec:
  storageClassName: rook-cephfs
  accessModes: [ReadWriteMany]
  resources:
    requests: {storage: 50Gi}`;

const affinityYaml = `affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: nvidia.com/gpu.product
          operator: In
          values: [NVIDIA-A10, NVIDIA-GeForce-RTX-3090, NVIDIA-L40]`;

const gpus: [string, number, string][] = [
  ["NVIDIA-A10", 278, "24 GB"],
  ["NVIDIA-GeForce-RTX-3090", 217, "24 GB"],
  ["NVIDIA-GeForce-RTX-2080-Ti", 122, "11 GB"],
  ["NVIDIA-L4", 96, "24 GB"],
  ["NVIDIA-GeForce-GTX-1080-Ti", 72, "11 GB"],
  ["Tesla-V100-SXM2-32GB", 68, "32 GB"],
  ["NVIDIA-L40", 68, "48 GB"],
  ["Tesla-V100-SXM2-16GB", 32, "16 GB"],
  ["NVIDIA-RTX-A4000", 31, "16 GB"],
  ["NVIDIA-GeForce-RTX-4090", 20, "24 GB"],
  ["NVIDIA-L40S", 8, "48 GB"],
];

/* ---------- page body ---------- */

/** The full Nautilus guide; the route at app/nautilus handles auth. */
export function NautilusGuide() {
  return (
    <SiteShell current="/journal">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-12 md:px-8 md:py-16">
        <Link href="/journal" className="text-sm text-[var(--hc-muted)] hover:text-[var(--hc-accent)]">
          ← Journal
        </Link>
        <header className="mt-4 max-w-3xl">
          <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.04em] text-[var(--hc-ink)] md:text-5xl">
            Nautilus guide
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--hc-body)]">
            Running GPU jobs on the National Research Platform for Hecate.
          </p>
          <p className="mt-2 text-xs text-[var(--hc-faint)]">Last checked against the cluster and NRP policy: 2026-11-29</p>
        </header>

        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <GuideNav items={nav} />
            </div>
          </aside>

          <article className="min-w-0 max-w-[760px] space-y-14">
            <div className="mb-8 flex justify-end">
              <CopyForLlm text={NAUTILUS_LLM_PROMPT} />
            </div>

            <Section id="overview" title="Overview">
              <P>
                Our lab runs GPU jobs on Nautilus, the Kubernetes cluster of the{" "}
                <A href="https://nrp.ai/documentation/">National Research Platform (NRP)</A>. Work
                happens in the namespace <C>ucsc-nath-lab</C>. Everything is driven with{" "}
                <C>kubectl</C> from your laptop.
              </P>
              <Table
                head={["", "Value"]}
                rows={[
                  ["Lab namespace", <C key="n">ucsc-nath-lab</C>],
                  ["Lab group", <C key="g">oidcgroup:ucsc-nath-lab</C>],
                  ["Login", "UCSC single sign-on (your CruzID), reached from NRP's login page"],
                  ["Pod limit", "200 pods in the namespace"],
                  ["Interactive pod cap", "6 hours; at most 2 GPUs, 32 GB RAM, 16 CPU cores"],
                  ["Restricted GPUs", "A100, H100, H200, GH200: quota is 0, needs an NRP reservation"],
                ]}
              />
              <Note>
                <strong className="text-[var(--hc-ink)]">Three rules matter most.</strong> Interactive
                pods die after 6 hours, so use Jobs for long runs. Keep requested GPUs busy, or NRP
                bans the namespace.{" "}
                <a href="#cleanup" className="font-medium text-[var(--hc-ink)] underline decoration-[var(--hc-accent)] underline-offset-[3px]">
                  Delete what you are done with
                </a>
                .
              </Note>
            </Section>

            <Section id="setup" title="One-time setup">
              <P>
                About 10 minutes. You need to be in the lab group first, so ask the lab admin before
                starting.
              </P>
              <ol className="space-y-6">
                <Step n={1}>
                  Log in at <A href="https://nrp.ai">nrp.ai</A>. Pick{" "}
                  <strong className="text-[var(--hc-ink)]">University of California, Santa Cruz</strong>{" "}
                  as your institution, and you&rsquo;ll be sent to the UCSC login page; sign in with your
                  CruzID. Accept the acceptable use policy.
                </Step>
                <Step n={2}>
                  Ask the lab admin to add you to <C>ucsc-nath-lab</C>. Once you&rsquo;re added, it
                  appears on your <A href="https://nrp.ai/namespaces">Namespaces page</A>.
                </Step>
                <Step n={3}>
                  <p>
                    Install <C>kubectl</C> and the <C>kubelogin</C> plugin. It&rsquo;s what lets <C>kubectl</C> open the UCSC login in your browser; you don&rsquo;t configure anything in it yourself.
                  </p>
                  <CodeBlock
                    lang="bash"
                    code={`# macOS
brew install kubectl
brew install int128/kubelogin/kubelogin
# Linux / other: kubectl krew install oidc-login`}
                  />
                </Step>
                <Step n={4}>
                  Download your config from <A href="https://nrp.ai/config">nrp.ai/config</A> and save it as{" "}
                  <C>~/.kube/config</C>.
                </Step>
                <Step n={5}>
                  <p>
                    Make the lab namespace your default, so you can drop <C>-n</C> from every command.
                  </p>
                  <CodeBlock
                    lang="bash"
                    code="kubectl config set-context --current --namespace=ucsc-nath-lab"
                  />
                </Step>
                <Step n={6}>
                  <p>Check that it works. The first command opens the UCSC login in your browser.</p>
                  <CodeBlock lang="bash" code={`kubectl auth whoami\nkubectl get pods`} />
                  <p>
                    <C>Groups</C> should include <C>oidcgroup:ucsc-nath-lab</C>. If not, you
                    haven&rsquo;t been added yet. Tokens expire; any <C>kubectl</C> command reopens
                    the browser when they do.
                  </p>
                </Step>
              </ol>
            </Section>

            <Section id="viewing" title="Viewing resources">
              <P>Read-only and safe to run anytime. Assumes the default namespace from setup.</P>
              <Table
                head={["Want to see", "Command"]}
                rows={[
                  ["Everything running in the lab", <C key="1">kubectl get pods,jobs,deployments</C>],
                  ["Who started what, on which node", <C key="2">kubectl get pods -o wide</C>],
                  [
                    "Why a pod is stuck or failing",
                    <span key="3">
                      <C>{"kubectl describe pod <name>"}</C> (read Events at the bottom)
                    </span>,
                  ],
                  [
                    "A pod's output",
                    <span key="4">
                      <C>{"kubectl logs <name>"}</C> (add <C>-f</C> to follow)
                    </span>,
                  ],
                  ["Recent namespace events", <C key="5">kubectl get events --sort-by=.lastTimestamp</C>],
                  ["Lab quotas and usage", <C key="6">kubectl get resourcequota</C>],
                  ["Storage volumes", <C key="7">kubectl get pvc</C>],
                  ["CPU / memory in use", <C key="8">kubectl top pods</C>],
                ]}
              />
              <P>
                <A href="https://grafana.nrp-nautilus.io">Grafana</A> shows GPU utilization per
                namespace and per pod. Check it to make sure your jobs actually use their GPUs.
              </P>
            </Section>

            <Section id="gpus" title="Finding GPUs">
              <P>
                The lab can request about 1,000 standard GPUs. The biggest pools are A10, RTX 3090
                and RTX 2080 Ti. A100, H100, H200 and GH200 sit under separate resource names, and
                our quota for them is 0.
              </P>
              <Table
                head={["GPU model (label value)", "In cluster", "VRAM"]}
                rows={gpus.map(([model, count, vram]) => [
                  <C key="m">{model}</C>,
                  count,
                  vram,
                ])}
              />
              <p className="text-xs text-[var(--hc-faint)]">
                Allocatable GPUs on 2026-11-29, busy or not. VRAM is the model spec.
              </p>
              <P>To see the current list yourself:</P>
              <CodeBlock
                lang="bash"
                code={`kubectl get nodes -l nvidia.com/gpu.product \\
  -o custom-columns=NODE:.metadata.name,GPU:.metadata.labels.nvidia\\.com/gpu\\.product,COUNT:.status.allocatable.nvidia\\.com/gpu`}
              />
              <P>
                The NRP <A href="https://nrp.ai/viz/resources">resources page</A> shows which GPUs
                are free right now. To pin a job to a model, add node affinity to the pod spec.
                Listing several models gets you scheduled sooner.
              </P>
              <CodeBlock lang="yaml" code={affinityYaml} />
              <P>
                For A100, H100 or H200 access, the lab admin requests a{" "}
                <A href="https://nrp.ai/reservations">reservation</A> from NRP.
              </P>
            </Section>

            <Section id="launching" title="Launching tasks">
              <P>
                Interactive pod to debug, Job for real runs. Put your name in every resource name,
                such as <C>alice-train</C>, so lab members can tell whose is whose.
              </P>

              <Sub id="interactive" title="Interactive GPU pod (max 6 hours)">
                <P>
                  Capped at 2 GPUs, 32 GB RAM and 16 CPU cores. <C>sleep</C> is fine here, because
                  the pod exists so you can <C>exec</C> into it.
                </P>
                <CodeBlock lang="yaml" file="alice-dev.yaml" code={podYaml} />
                <CodeBlock
                  lang="bash"
                  code={`kubectl apply -f alice-dev.yaml
kubectl get pod alice-dev -w        # wait for Running, Ctrl-C to stop watching
kubectl exec -it alice-dev -- bash  # shell inside; run nvidia-smi
kubectl delete pod alice-dev        # when done`}
                />
              </Sub>

              <Sub id="job" title="Batch Job (long runs)">
                <P>A Job runs your command to completion and doesn&rsquo;t hit the 6-hour pod limit.</P>
                <CodeBlock lang="yaml" file="alice-train.yaml" code={jobYaml} />
                <CodeBlock
                  lang="bash"
                  code={`kubectl apply -f alice-train.yaml
kubectl logs -f job/alice-train
kubectl delete job alice-train`}
                />
              </Sub>

              <Sub id="storage" title="Persistent storage">
                <P>A pod&rsquo;s disk is wiped when it ends. Keep datasets and checkpoints on a volume (PVC).</P>
                <CodeBlock lang="yaml" file="alice-data.yaml" code={pvcYaml} />
                <P>
                  See NRP&rsquo;s{" "}
                  <A href="https://nrp.ai/documentation/userdocs/storage/ceph/">storage docs</A> for the
                  storage class closest to your nodes.
                </P>
                <Note>
                  Don&rsquo;t install conda or pip packages onto CephFS; put them in the container
                  image or the pod&rsquo;s local disk. Storage not accessed for 6 months can be purged
                  without notice, so keep a copy of anything you need.
                </Note>
              </Sub>

              <Sub id="files" title="Moving files">
                <CodeBlock
                  lang="bash"
                  code={`kubectl cp ./code alice-dev:/data/project   # laptop -> pod
kubectl cp alice-dev:/data/out ./out        # pod -> laptop`}
                />
                <P>
                  For code, <C>git clone</C> inside the pod is usually easier than copying.
                </P>
              </Sub>
            </Section>

            <section
              id="cleanup"
              className="scroll-mt-28 rounded-xl border-2 border-[var(--hc-accent)] bg-white/70 p-6 md:p-8"
            >
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--hc-accent)] uppercase">
                Do this every time you finish
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.025em] text-[var(--hc-ink)]">
                Stopping and cleaning up
              </h2>
              <div className="mt-5 space-y-5">
                <P>
                  A pod you forgot holds its GPU, so nobody else can use it, and idle GPUs are the
                  fastest way to get the whole lab namespace banned. Finished Jobs, pods and volumes
                  also count against the lab&rsquo;s 200-pod quota and storage.
                </P>
                <ol className="space-y-6">
                  <Step n={1}>
                    <p>See what you have running. Your resources all start with your name.</p>
                    <CodeBlock lang="bash" code="kubectl get pods,jobs,deployments,pvc | grep alice" />
                  </Step>
                  <Step n={2}>
                    <p>Delete what you&rsquo;re done with.</p>
                    <CodeBlock
                      lang="bash"
                      code={`kubectl delete pod alice-dev        # interactive pod
kubectl delete job alice-train      # Job, and the pods it created
kubectl delete deployment alice-web # Deployment, and its pods`}
                    />
                  </Step>
                  <Step n={3}>
                    <p>
                      Delete volumes only once you&rsquo;ve copied off anything you need.{" "}
                      <strong className="text-[var(--hc-ink)]">Deleting a PVC destroys its data.</strong>
                    </p>
                    <CodeBlock lang="bash" code="kubectl delete pvc alice-data" />
                  </Step>
                  <Step n={4}>
                    <p>Check that nothing of yours is left.</p>
                    <CodeBlock lang="bash" code="kubectl get pods,jobs,deployments,pvc | grep alice" />
                  </Step>
                </ol>
                <P>
                  To make Jobs clean up after themselves, add these to the Job&rsquo;s <C>spec</C>.{" "}
                  <C>activeDeadlineSeconds</C> stops a runaway Job, and{" "}
                  <C>ttlSecondsAfterFinished</C> deletes the Job and its pods after it ends, so read
                  its logs before then.
                </P>
                <CodeBlock
                  lang="yaml"
                  code={`spec:
  activeDeadlineSeconds: 172800    # stop after 48 hours, finished or not
  ttlSecondsAfterFinished: 86400   # delete 24 hours after it ends`}
                />
                <P>
                  If a pod stays in <C>Terminating</C> for more than a few minutes, run{" "}
                  <C>{"kubectl delete pod <name> --grace-period=0 --force"}</C>. Only do this for your
                  own pods.
                </P>
              </div>
            </section>

            <Section id="policies" title="Usage policies">
              <P>
                Nautilus is shared, and NRP enforces these rules automatically. Breaking them can ban
                the whole lab namespace, not just you. The authoritative list is NRP&rsquo;s{" "}
                <A href="https://nrp.ai/documentation/userdocs/start/policies/">cluster policies</A>,
                which change over time.
              </P>
              <Table
                head={["Rule", "In practice"]}
                rows={[
                  [
                    "Interactive pods: 6-hour cap",
                    "Pods without a controller are deleted after 6 hours and capped at 2 GPUs, 32 GB RAM, 16 CPU cores. Use a Job for anything longer or bigger.",
                  ],
                  [
                    "Keep GPUs busy",
                    "Nobody else can use a GPU you hold. Keep utilization above 40%, ideally near 100%; NRP bans namespaces with under-used requests.",
                  ],
                  [
                    "Limits within 20% of requests",
                    "Applies to CPU, memory and ephemeral storage. Simplest: set limits equal to requests.",
                  ],
                  [
                    <span key="s">
                      No <C>sleep</C> in Jobs
                    </span>,
                    <span key="s2">
                      A Job running <C>sleep infinity</C>, or a script ending in <C>sleep</C>, gets the
                      namespace banned.
                    </span>,
                  ],
                  [
                    "Deployments expire, get no GPUs",
                    "Deleted after 2 weeks unless NRP grants an exception, and they can't request GPUs.",
                  ],
                  ["Clean up", "Delete finished Jobs and pods. Delete PVCs you no longer need."],
                ]}
              />
              <P>
                If pods stop scheduling with quota errors, run <C>kubectl get resourcequota</C> to see
                which limit you hit. If it looks like a restriction on the namespace, contact NRP
                support in <A href="https://nrp.ai/contact/">Matrix</A> and tell the lab admin.
              </P>
            </Section>

            <Section id="troubleshooting" title="Troubleshooting">
              <Table
                head={["Symptom", "Likely cause", "Fix"]}
                rows={[
                  [
                    "Browser login pops up again",
                    "Token expired",
                    <span key="1">
                      Log in again. If it fails, delete <C>~/.kube/cache/oidc-login</C> and retry.
                    </span>,
                  ],
                  [
                    <C key="2">Forbidden</C>,
                    "Not in the lab group yet, or wrong namespace",
                    <span key="2b">
                      Check <C>kubectl auth whoami</C> and <C>kubectl config get-contexts</C>.
                    </span>,
                  ],
                  [
                    <span key="3">
                      Pod stuck in <C>Pending</C>
                    </span>,
                    "No free GPU of that type, or quota hit",
                    <span key="3b">
                      <C>{"kubectl describe pod <name>"}</C>, then widen your GPU list or lower the
                      request.
                    </span>,
                  ],
                  [
                    <C key="4">exceeded quota</C>,
                    "Restricted GPU (A100/H100) or over the 200-pod cap",
                    "Use a standard GPU, or clean up old pods.",
                  ],
                  [
                    <C key="5">OOMKilled</C>,
                    "Memory limit too low",
                    "Raise memory in both requests and limits.",
                  ],
                  [
                    <C key="6">ImagePullBackOff</C>,
                    "Typo in image name, or private image",
                    "Check the image tag. Use a public registry or add a pull secret.",
                  ],
                  ["Command hangs", "Waiting on the browser login", "Finish the login in the browser tab it opened."],
                ]}
              />
            </Section>

            <Section id="links" title="Help and links">
              <ul className="grid gap-3 sm:grid-cols-2">
                {[
                  ["NRP documentation", "https://nrp.ai/documentation/", "Official user docs"],
                  ["nrp.ai", "https://nrp.ai", "Account, namespaces, GPU availability"],
                  ["Grafana", "https://grafana.nrp-nautilus.io", "GPU utilization dashboards"],
                  ["NRP Matrix chat", "https://nrp.ai/contact/", "NRP admins answer support questions"],
                ].map(([label, href, desc]) => (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-[var(--hc-rule)] px-4 py-3 transition-colors hover:border-[var(--hc-ink)]"
                    >
                      <span className="font-semibold text-[var(--hc-ink)]">{label} ↗</span>
                      <span className="mt-0.5 block text-sm text-[var(--hc-muted)]">{desc}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          </article>
        </div>
      </div>
    </SiteShell>
  );
}
