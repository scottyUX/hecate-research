# Request for the ucsc-nath-lab namespace admin (E10 RBAC)

Copy the message below to the namespace admin (NRP portal: Namespaces → ucsc-nath-lab → admins).

---

Hi, could you apply a small Role + RoleBinding in `ucsc-nath-lab` for my E10 experiment?

The ServiceAccount `e10cx-runner` already exists (I created it). My run pods use it to
start and delete short-lived CPU pods (one per agent session / test grading) in this
namespace only. Namespace members can't create Roles or RoleBindings, so I need an admin
to run:

    kubectl apply -f e10cx-rbac.yaml

It only grants pods create/get/list/watch/delete, pods/exec, and pods/log, scoped to
`ucsc-nath-lab`. No cluster-wide permissions. Thanks!

---

## e10cx-rbac.yaml (attach this)

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: e10cx-sandboxes
  namespace: ucsc-nath-lab
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["create", "get", "list", "watch", "delete"]
  - apiGroups: [""]
    resources: ["pods/exec"]
    verbs: ["create", "get"]
  - apiGroups: [""]
    resources: ["pods/log"]
    verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: e10cx-sandboxes
  namespace: ucsc-nath-lab
subjects:
  - kind: ServiceAccount
    name: e10cx-runner
    namespace: ucsc-nath-lab
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: e10cx-sandboxes
```
