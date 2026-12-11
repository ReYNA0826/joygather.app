import json, os, sys, urllib.request
URL, KEY = os.environ["SUPABASE_URL"], os.environ["SUPABASE_PUBLISHABLE_KEY"]
def req(m, p, t, b=None, prefer=None):
    h={"apikey":KEY,"Authorization":f"Bearer {t}","Content-Type":"application/json"}
    if prefer: h["Prefer"]=prefer
    r=urllib.request.Request(URL+p,method=m,headers=h,data=json.dumps(b).encode() if b is not None else None)
    with urllib.request.urlopen(r) as x: s=x.read().decode(); return json.loads(s) if s else None
S={n:json.load(open(f"/tmp/rls/{n}.json")) for n in "abcdm"}
g=req("POST","/rest/v1/ss_groups",S["a"]["access_token"],{"owner_id":S["a"]["user_id"],"name":"Prueba mensajes UI","budget_min":10,"budget_max":30},"return=representation")[0]
for n,nm in (("b","Beto"),("c","Caro"),("d","Dani")): req("POST","/rest/v1/rpc/ss_join",S[n]["access_token"],{"_code":g["join_code"],"_display_name":nm})
req("POST","/rest/v1/rpc/ss_run_draw",S["a"]["access_token"],{"_group":g["id"]})
rows=req("GET",f"/rest/v1/ss_assignments?group_id=eq.{g['id']}",S["b"]["access_token"])
parts=req("GET",f"/rest/v1/ss_participants?group_id=eq.{g['id']}",S["a"]["access_token"])
uid={p["id"]:p["user_id"] for p in parts}
rcv=next(n for n in "cd" if S[n]["user_id"]==uid[rows[0]["receiver_id"]])
json.dump({"gid":g["id"],"receiver":rcv},open("/tmp/browser/santa-msg/state.json","w")); print("receiver",rcv)
