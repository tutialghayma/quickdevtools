# Needs the five pinned schema files from schemas/k8s-sources.json saved as <kind>.json (configmap, service, ingress, deployment, pod) in K8S_SCHEMA_DIR.
# Generates k8s-oracle.json: hand-written valid Kubernetes objects plus seeded random mutations, each validated by Python jsonschema 4.26 (Draft 7, no format checks).
import json, random, copy, hashlib, os, jsonschema
from jsonschema import Draft7Validator
src = json.load(open('schemas/k8s-sources.json'))
base = {
 'ConfigMap': [{"apiVersion":"v1","kind":"ConfigMap","metadata":{"name":"app","namespace":"default","labels":{"a":"b"}},"data":{"k":"v"},"binaryData":{"b":"aGk="}}],
 'Service': [{"apiVersion":"v1","kind":"Service","metadata":{"name":"web"},"spec":{"type":"ClusterIP","selector":{"app":"web"},"ports":[{"port":80,"targetPort":8080,"protocol":"TCP","name":"http"}]}}],
 'Ingress': [{"apiVersion":"networking.k8s.io/v1","kind":"Ingress","metadata":{"name":"ing","annotations":{"x":"y"}},"spec":{"ingressClassName":"nginx","rules":[{"host":"a.example.com","http":{"paths":[{"path":"/","pathType":"Prefix","backend":{"service":{"name":"web","port":{"number":80}}}}]}}],"tls":[{"hosts":["a.example.com"],"secretName":"t"}]}}],
 'Deployment': [{"apiVersion":"apps/v1","kind":"Deployment","metadata":{"name":"web","labels":{"app":"web"}},"spec":{"replicas":3,"selector":{"matchLabels":{"app":"web"}},"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":"25%","maxUnavailable":1}},"template":{"metadata":{"labels":{"app":"web"}},"spec":{"containers":[{"name":"web","image":"nginx:1.27","ports":[{"containerPort":80}],"resources":{"requests":{"cpu":"250m","memory":"256Mi"},"limits":{"cpu":"500m","memory":"512Mi"}},"env":[{"name":"A","value":"1"},{"name":"B","valueFrom":{"secretKeyRef":{"name":"s","key":"k"}}}],"livenessProbe":{"httpGet":{"path":"/","port":80},"periodSeconds":10}}],"volumes":[{"name":"v","emptyDir":{}}]}}}}],
 'Pod': [{"apiVersion":"v1","kind":"Pod","metadata":{"name":"p"},"spec":{"restartPolicy":"Always","containers":[{"name":"c","image":"busybox","command":["sh","-c","sleep 1"],"securityContext":{"runAsNonRoot":True,"capabilities":{"drop":["ALL"]}}}],"nodeSelector":{"disk":"ssd"},"tolerations":[{"key":"k","operator":"Exists","effect":"NoSchedule"}]}}],
}
rnd = random.Random(20261207)
def paths(o, p=()):
    yield p, o
    if isinstance(o, dict):
        for k, v in o.items(): yield from paths(v, p + (k,))
    elif isinstance(o, list):
        for i, v in enumerate(o): yield from paths(v, p + (i,))
def get(o, p):
    for k in p: o = o[k]
    return o
def mutate(d):
    d = copy.deepcopy(d); ps = [p for p, _ in paths(d) if p]
    p = rnd.choice(ps); par = get(d, p[:-1]); k = p[-1]; kind = rnd.choice(['delete', 'type', 'unknown', 'enum', 'neg', 'null'])
    if kind == 'delete': del par[k]
    elif kind == 'type': par[k] = rnd.choice([123, "str", True, [], {}, 1.5])
    elif kind == 'null': par[k] = None
    elif kind == 'neg': par[k] = -1
    elif kind == 'unknown':
        t = get(d, p) if isinstance(get(d, p), dict) else par
        if isinstance(t, dict): t['bogusKey'] = 1
    else:
        v = par[k]
        par[k] = (v + "x") if isinstance(v, str) else [v]
    return d
cases = []
for kind, docs in base.items():
    sch = json.load(open(os.path.join(os.environ.get('K8S_SCHEMA_DIR', '/tmp/k8s'), '%s.json' % kind.lower())))
    V = Draft7Validator(sch)
    def rec(d, tag):
        errs = sorted({(('/' + '/'.join(str(x) for x in e.absolute_path)) if e.absolute_path else '', e.validator) for e in V.iter_errors(d)})
        cases.append({'kind': kind, 'tag': tag, 'data': d, 'py_valid': not errs, 'py_errors': [list(e) for e in errs]})
    for d in docs:
        rec(d, 'base')
        for i in range(60): rec(mutate(d), 'mut')
json.dump(cases, open('k8s-oracle.json', 'w'), separators=(',', ':'))
print(len(cases), sum(c['py_valid'] for c in cases), 'valid')
