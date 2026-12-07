ound the exact regression in the latest merge, commit b94124d at 12:48—four minutes before the failure.

The commit added this read-only mount to both ingest Deployments:
volumeMounts:
name: csv-db-password
mountPath: /run/secrets
readOnly: true
See [mps-eae2kg pipeline (line 138)](/home/keb/D7017E/D7017E-delivery/k8s/datasets/mps-eae2kg/pipeline.yaml:138) and [mps-eae2kg-full pipeline (line 141)](/home/keb/D7017E/D7017E-delivery/k8s/datasets/mps-eae2kg-full/pipeline.yaml:141).

Kubernetes also tries to mount its service-account token at:
/var/run/secrets/kubernetes.io/serviceaccount
Because /var/run resolves to /run, Kubernetes tries to create that directory inside the newly mounted read-only /run/secrets, producing the reported error.

The repository already handles this exact conflict for the TimescaleDB pod at [pipeline.yaml (line 42)](/home/keb/D7017E/D7017E-delivery/k8s/datasets/mps-eae2kg/pipeline.yaml:42), but the setting was omitted from the new ingest changes.

Add this to both ingest pod specs:
template:
  spec:
    automountServiceAccountToken: false
    containers:
So yes: the latest commit caused the failure. It would fail on server-1 as well; server-2 was incidental. This is a manifest-only correction and does not require another ingest image version.




https://argocd-argocd-tailscale-ingress-1.tail74caa2.ts.net/applications/argocd/d7017e?view=tree&resource=&rollback=-1&node=apps%2FReplicaSet%2Fd7017e%2Fingest-mps-eae2kg-full-5fd778dcd%2F0&tab=logs
admin
