"""RLS / guest-token checks against the live backend through the public Data API.
Usage: python3 rls_check.py setup <sessionA.json> <sessionB.json>   then   python3 rls_check.py verify
Writes ids to /tmp/rls_state.json. Never prints tokens."""
import json, os, re, sys, threading, urllib.request, urllib.error

env = dict(re.findall(r'^(\w+)="?([^"\n]*)"?$', open(".env").read(), re.M))
# RLS_TARGET=local points at a draft's isolated backend instead of the hosted one in .env.
if os.environ.get("RLS_TARGET") == "local":
    URL, KEY = os.environ["SUPABASE_URL"], os.environ["SUPABASE_PUBLISHABLE_KEY"]
else:
    URL, KEY = env["VITE_SUPABASE_URL"], env["VITE_SUPABASE_PUBLISHABLE_KEY"]
STATE = "/tmp/rls_state.json"

def req(method, path, token=None, body=None, prefer=None):
    h = {"User-Agent": "Mozilla/5.0 rls-check", "apikey": KEY, "Content-Type": "application/json", "Authorization": f"Bearer {token or KEY}"}
    if prefer: h["Prefer"] = prefer
    r = urllib.request.Request(URL + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(r) as resp:
            txt = resp.read().decode(); return resp.status, (json.loads(txt) if txt else None)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:200]

def rpc(name, args, token=None): return req("POST", f"/rest/v1/rpc/{name}", token, args)

results = []
def check(name, ok): results.append((name, ok)); print(("PASS " if ok else "FAIL ") + name)

if sys.argv[1] == "setup":
    A = json.load(open(sys.argv[2]))["access_token"]; B = json.load(open(sys.argv[3]))["access_token"]
    s, c = req("POST", "/rest/v1/celebrations", A, {"title": "RLS test A", "starts_at": "2027-12-24T23:00:00Z", "owner_id": json.load(open(sys.argv[2]))["user_id"]}, "return=representation")
    if s >= 300: print("insert failed", s, c); sys.exit(1)
    cid = c[0]["id"]
    _, gx = req("POST", "/rest/v1/celebration_guests", A, {"celebration_id": cid, "name": "Guest X", "plus_ones_allowed": 1}, "return=representation")
    _, gy = req("POST", "/rest/v1/celebration_guests", A, {"celebration_id": cid, "name": "Guest Y"}, "return=representation")
    gx, gy = gx[0]["id"], gy[0]["id"]
    _, tx = rpc("create_guest_link", {"_guest_id": gx}, A)
    _, ty = rpc("create_guest_link", {"_guest_id": gy}, A)
    # Guest Y answers privately
    rpc("submit_rsvp", {"_token": ty, "_status": "no", "_plus_ones": 0, "_dietary_notes": "", "_bringing": "", "_message": "secret-from-Y"})

    # 1. user B cannot read A's celebration or guests
    s, rows = req("GET", f"/rest/v1/celebrations?id=eq.{cid}", B); check("B cannot read A's celebration", s == 200 and rows == [])
    s, rows = req("GET", f"/rest/v1/celebration_guests?celebration_id=eq.{cid}", B); check("B cannot read A's guests", s == 200 and rows == [])
    s, rows = req("GET", f"/rest/v1/invitation_responses?guest_id=eq.{gy}", B); check("B cannot read A's responses", s == 200 and rows == [])
    s, _ = req("PATCH", f"/rest/v1/celebrations?id=eq.{cid}", B, {"title": "hacked"}, "return=representation"); 
    _, mine = req("GET", f"/rest/v1/celebrations?id=eq.{cid}", A); check("B cannot edit A's celebration", mine[0]["title"] == "RLS test A")
    s, _ = rpc("create_guest_link", {"_guest_id": gx}, B); check("B cannot create links for A's guests", s >= 400)
    s, rows = req("GET", "/rest/v1/guest_invite_tokens?select=*", A); check("Tokens table unreadable even by host", s >= 400 or rows == [])
    s, rows = req("GET", f"/rest/v1/celebrations?id=eq.{cid}"); check("Anonymous visitor cannot read celebrations", s >= 400 or rows == [])
    req("POST", "/rest/v1/celebration_invitations", A, {"celebration_id": cid, "draft": {"headline": "draft-secret"}, "published": {"template": "luxury", "headline": "Published A"}}, "return=minimal")
    s, rows = req("GET", f"/rest/v1/celebration_invitations?celebration_id=eq.{cid}", B); check("B cannot read A's invitation design", s == 200 and rows == [])
    s, _ = req("POST", "/rest/v1/celebration_invitations", B, {"celebration_id": cid, "draft": {}}); check("B cannot write A's invitation design", s >= 400)
    s, _ = req("POST", "/rest/v1/celebration_members", B, {"celebration_id": cid, "user_id": json.load(open(sys.argv[3]))["user_id"], "role": "cohost"}); check("B cannot add itself as cohost", s >= 400)

    # 2. guest X's token sees only X
    _, inv = rpc("get_invitation_by_token", {"_token": tx})
    blob = json.dumps(inv)
    check("Token X returns guest X", inv and inv["guest"]["name"] == "Guest X")
    check("Guest gets the published design, never the draft", inv["design"]["headline"] == "Published A" and "draft-secret" not in blob)
    check("Token X never exposes guest Y or Y's reply", "Guest Y" not in blob and "secret-from-Y" not in blob)
    _, r = rpc("submit_rsvp", {"_token": tx, "_status": "yes", "_plus_ones": 9, "_dietary_notes": "", "_bringing": "", "_message": ""})
    _, inv = rpc("get_invitation_by_token", {"_token": tx}); check("Plus-ones clamped to allowance (9 -> 1)", r == "ok" and inv["response"]["plus_ones"] == 1)
    _, inv = rpc("get_invitation_by_token", {"_token": "0" * 64}); check("Made-up token rejected", inv is None)

    # 3. revoked token rejected
    _, tx2 = rpc("create_guest_link", {"_guest_id": gx}, A)  # regenerating revokes the old one
    _, inv = rpc("get_invitation_by_token", {"_token": tx}); check("Old link rejected after regenerate", inv is None)
    _, r = rpc("submit_rsvp", {"_token": tx, "_status": "yes", "_plus_ones": 0, "_dietary_notes": "", "_bringing": "", "_message": ""}); check("Old link cannot RSVP", r == "invalid")
    rpc("revoke_guest_link", {"_guest_id": gx}, A)
    _, inv = rpc("get_invitation_by_token", {"_token": tx2}); check("Revoked link rejected", inv is None)
    json.dump({"cid": cid, "gy": gy, "ty": ty, "A": sys.argv[2]}, open(STATE, "w"))

elif sys.argv[1] == "verify":
    st = json.load(open(STATE))
    _, inv = rpc("get_invitation_by_token", {"_token": st["ty"]}); check("Expired link rejected", inv is None)
    _, r = rpc("submit_rsvp", {"_token": st["ty"], "_status": "yes", "_plus_ones": 0, "_dietary_notes": "", "_bringing": "", "_message": ""}); check("Expired link cannot RSVP", r == "invalid")
    A = json.load(open(st["A"]))["access_token"]
    s, _ = req("DELETE", f"/rest/v1/celebrations?id=eq.{st['cid']}", A); check("Owner deletes test celebration (cleanup)", s < 300)

elif sys.argv[1] == "santa":
    # usage: rls_check.py santa A.json B.json C.json D.json [E.json]  (A organizes, B/C/D take part, E is a stranger)
    S = [json.load(open(f)) for f in sys.argv[2:6]]
    A, B, C, D = [x["access_token"] for x in S]
    s, g = req("POST", "/rest/v1/ss_groups", A, {"owner_id": S[0]["user_id"], "name": "RLS santa", "budget_min": 10, "budget_max": 30}, "return=representation")
    if s >= 300: print("group insert failed", s, g); sys.exit(1)
    gid, code = g[0]["id"], g[0]["join_code"]
    s, _ = rpc("ss_join", {"_code": code, "_display_name": "Anon"}); check("Signed-out visitor cannot join", s >= 400)
    pid = {}
    for name, tok in (("B", B), ("C", C), ("D", D)):
        _, r = rpc("ss_join", {"_code": code, "_display_name": name}, tok); pid[name] = r
    _, parts = req("GET", f"/rest/v1/ss_participants?group_id=eq.{gid}&select=id,display_name", A)
    ids = {p["display_name"]: p["id"] for p in parts}
    check("Three participants joined", len(ids) == 3 and all(v == gid for v in pid.values()))
    s, _ = req("PATCH", f"/rest/v1/ss_groups?id=eq.{gid}", A, {"status": "drawn"}); 
    _, gg = req("GET", f"/rest/v1/ss_groups?id=eq.{gid}", A); check("Organizer cannot fake status=drawn", gg[0]["status"] == "open")
    s, _ = req("POST", "/rest/v1/ss_exclusions", B, {"group_id": gid, "a_id": ids["B"], "b_id": ids["C"]}); check("Participant cannot add exclusions", s >= 400)
    s, ex = req("POST", "/rest/v1/ss_exclusions", A, {"group_id": gid, "a_id": ids["B"], "b_id": ids["C"]}, "return=representation")
    _, r = rpc("ss_check_draw", {"_group": gid}, A); check("Impossible setup detected before draw (3 people + 1 exclusion)", r == "impossible")
    _, r = rpc("ss_run_draw", {"_group": gid}, A)
    _, summ = rpc("ss_draw_summary", {"_group": gid}, A)
    check("Impossible draw refused and nothing saved", r == "impossible" and summ["assigned"] == 0)
    s, _ = rpc("ss_run_draw", {"_group": gid}, B); check("Participant cannot run the draw", s >= 400)
    req("DELETE", f"/rest/v1/ss_exclusions?id=eq.{ex[0]['id']}", A)
    _, r = rpc("ss_check_draw", {"_group": gid}, A); check("Possible after removing the exclusion", r == "ok")
    s, _ = req("POST", "/rest/v1/ss_assignments", B, {"group_id": gid, "giver_id": ids["B"], "receiver_id": ids["C"]}); check("Nobody can write assignments directly", s >= 400)
    req("POST", "/rest/v1/ss_wishlist_items", C, {"participant_id": ids["C"], "title": "wish-of-C"})
    s, _ = req("POST", "/rest/v1/ss_wishlist_items", B, {"participant_id": ids["C"], "title": "forged"}); check("Cannot write someone else's wishlist", s >= 400)
    _, r = rpc("ss_run_draw", {"_group": gid}, A); check("Draw succeeds", r == "ok")
    mine = {}
    for name, tok in (("B", B), ("C", C), ("D", D)):
        _, rows = req("GET", f"/rest/v1/ss_assignments?group_id=eq.{gid}", tok); mine[name] = rows
    check("Each participant reads exactly one assignment (their own)", all(len(v) == 1 and v[0]["giver_id"] == ids[k] for k, v in mine.items()))
    check("Nobody draws themselves", all(v[0]["receiver_id"] != ids[k] for k, v in mine.items()))
    check("Everyone receives exactly one gift", sorted(v[0]["receiver_id"] for v in mine.values()) == sorted(ids.values()))
    _, rows = req("GET", f"/rest/v1/ss_assignments?group_id=eq.{gid}", A); check("Organizer cannot read any assignment", rows == [])
    giver_of_c = next(k for k, v in mine.items() if v[0]["receiver_id"] == ids["C"])
    other = next(k for k in ("B", "D") if k != giver_of_c)
    tok = {"B": B, "C": C, "D": D}
    _, w = req("GET", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", tok[giver_of_c]); check("C's giver reads C's wishlist", len(w) == 1)
    _, w = req("GET", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", tok[other]); check("Others cannot read C's wishlist", w == [])
    _, w = req("GET", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", A); check("Organizer cannot read C's wishlist", w == [])
    # C1: the old helpers that took any user id must be closed to every caller (member, organizer, stranger, anon)
    E = json.load(open(sys.argv[6]))["access_token"] if len(sys.argv) > 6 else None
    callers = [("member", tok[other]), ("organizer", A), ("anon", None)] + ([("stranger", E)] if E else [])
    for label, t in callers:
        s, _ = rpc("ss_gives_to", {"_receiver": ids["C"], "_uid": S[1]["user_id"]}, t); check(f"{label} cannot call ss_gives_to", s in (401, 403))
        s, _ = rpc("ss_participant_user", {"_participant": ids["C"]}, t); check(f"{label} cannot call ss_participant_user", s in (401, 403))
    _, r = rpc("ss_i_give_to", {"_receiver": ids["C"]}, tok[giver_of_c]); check("ss_i_give_to true for the real giver", r is True)
    _, r = rpc("ss_i_give_to", {"_receiver": ids["C"]}, tok[other]); check("ss_i_give_to false for another member", r is False)
    _, r = rpc("ss_i_give_to", {"_receiver": ids["C"]}, A); check("ss_i_give_to false for the organizer", r is False)
    _, r = rpc("ss_is_mine", {"_participant": ids["C"]}, tok[other]); check("ss_is_mine false for someone else's id", r is False)
    _, r = rpc("ss_is_mine", {"_participant": ids["C"]}, C); check("ss_is_mine true for own id", r is True)
    if E:
        _, rows = req("GET", f"/rest/v1/ss_assignments?group_id=eq.{gid}", E); check("Stranger reads 0 assignments", rows == [])
    s, w = req("POST", "/rest/v1/ss_wishlist_items", B, {"participant_id": ids["B"], "title": "b1"}, "return=representation"); check("Participant inserts own wishlist item", s < 300)
    s, _ = req("PATCH", f"/rest/v1/ss_wishlist_items?id=eq.{w[0]['id']}", B, {"title": "b2"}); _, w2 = req("GET", f"/rest/v1/ss_wishlist_items?id=eq.{w[0]['id']}", B); check("Participant updates own item", w2[0]["title"] == "b2")
    req("PATCH", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", tok[other], {"title": "hacked"})
    req("DELETE", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", tok[other])
    _, w3 = req("GET", f"/rest/v1/ss_wishlist_items?participant_id=eq.{ids['C']}", C); check("Others cannot update/delete C's items", len(w3) == 1 and w3[0]["title"] == "wish-of-C")
    s, _ = req("DELETE", f"/rest/v1/ss_wishlist_items?id=eq.{w[0]['id']}", B); _, w4 = req("GET", f"/rest/v1/ss_wishlist_items?id=eq.{w[0]['id']}", B); check("Participant deletes own item", w4 == [])
    _, r = rpc("ss_run_draw", {"_group": gid}, A); check("Draw cannot be repeated", r == "drawn")
    _, r = rpc("ss_join", {"_code": code, "_display_name": "Late"}, A); check("Nobody can join after the draw", r == "drawn")
    s, _ = req("DELETE", f"/rest/v1/ss_participants?id=eq.{ids['B']}", B, prefer="return=representation")
    _, parts = req("GET", f"/rest/v1/ss_participants?group_id=eq.{gid}", A); check("Participants cannot leave after the draw", len(parts) == 3)
    s, _ = req("DELETE", f"/rest/v1/ss_groups?id=eq.{gid}", A); check("Organizer deletes test group (cleanup)", s < 300)

elif sys.argv[1] == "elephant":
    # usage: rls_check.py elephant A.json B.json   (A hosts the game, B hosts another room). Plays a full 4-player game.
    import time
    A = json.load(open(sys.argv[2]))["access_token"]; B = json.load(open(sys.argv[3]))["access_token"]
    s, gid = rpc("we_create_game", {"_name": "RLS elephant", "_budget_min": 10, "_budget_max": 25, "_currency": "USD", "_max_players": 4, "_gift_count": 5,
        "_max_steals": 2, "_turn_seconds": 15, "_final_swap": True, "_order_mode": "random"}, A)
    if s >= 300: print("create failed", s, gid); sys.exit(1)
    s, _ = rpc("we_create_game", {"_name": "x", "_budget_min": None, "_budget_max": None, "_currency": "USD", "_max_players": 4, "_gift_count": 4,
        "_max_steals": 2, "_turn_seconds": 60, "_final_swap": True, "_order_mode": "random"}); check("Signed-out visitor cannot create a game", s >= 400)
    host = lambda: rpc("we_host_state", {"_game": gid}, A)[1]
    code = host()["game"]["join_code"]
    tok = {}
    for n in ("Ana", "Beto", "Caro", "Dani"):
        _, r = rpc("we_join", {"_code": code, "_name": n}); tok[n] = r["token"]
    _, r = rpc("we_join", {"_code": code, "_name": "Eva"}); check("Room is full at max players", r.get("error") == "full")
    _, r = rpc("we_join", {"_code": "ZZZZZZ", "_name": "Eva"}); check("Unknown code rejected", r.get("error") == "not_found")
    check("Four players joined without accounts", len(host()["players"]) == 4)
    s, _ = rpc("we_start", {"_game": gid}, B); _, r = rpc("we_start", {"_game": gid}, B); check("Another host cannot start this room", r == "forbidden")
    _, r = rpc("we_start", {"_game": gid}, A); check("Host starts the game", r == "ok")
    _, r = rpc("we_join", {"_code": code, "_name": "Late"}); check("Nobody joins after start", r.get("error") == "started")
    st = lambda n: rpc("we_state", {"_token": tok[n]})[1]
    snap = st("Ana")
    seat = {p["seat"]: p for p in snap["players"]}; byid = {p["id"]: p["name"] for p in snap["players"]}
    P = {k: seat[k]["name"] for k in (1, 2, 3, 4)}  # seat -> name
    gifts = lambda sn: {g["id"]: g for g in sn["gifts"]}
    ver = lambda: st(P[1])["game"]["version"]
    closed = lambda sn: [g["id"] for g in sn["gifts"] if g["status"] == "closed"]
    blob = json.dumps(snap); check("Player state never contains seat keys", all(t not in blob for t in tok.values()) and "token_hash" not in blob)
    v = ver(); c = closed(st(P[1]))
    _, r = rpc("we_open", {"_token": tok[P[2]], "_gift": c[0], "_version": v}); check("Out-of-turn move rejected", r == "not_your_turn")
    _, r = rpc("we_open", {"_token": "f" * 64, "_gift": c[0], "_version": v}); check("Made-up seat key rejected", r == "invalid_seat")
    _, r = rpc("we_open", {"_token": tok[P[1]], "_gift": c[0], "_version": v - 1}); check("Stale/duplicate move rejected (old version)", r == "stale")
    X = c[0]
    _, r = rpc("we_open", {"_token": tok[P[1]], "_gift": X, "_version": v}); check("Seat 1 opens a box", r == "ok")
    _, r = rpc("we_open", {"_token": tok[P[1]], "_gift": c[1], "_version": v}); check("Same move sent twice is rejected", r in ("not_your_turn", "stale"))
    rpc("we_describe", {"_token": tok[P[1]], "_gift": X, "_text": "Vela aromática"})
    _, r = rpc("we_describe", {"_token": tok[P[2]], "_gift": X, "_text": "hack"}); check("Only the opener can describe the gift", r == "not_opener")
    _, r = rpc("we_steal", {"_token": tok[P[2]], "_gift": X, "_version": ver()}); check("Seat 2 steals from seat 1", r == "ok")
    sn = st(P[1]); check("Stolen-from player gets the turn", sn["game"]["current_player_id"] == seat[1]["id"])
    _, r = rpc("we_steal", {"_token": tok[P[1]], "_gift": X, "_version": ver()}); check("No immediate steal-back", r == "no_steal_back")
    Y = closed(sn)[0]
    _, r = rpc("we_open", {"_token": tok[P[1]], "_gift": Y, "_version": ver()}); check("Seat 1 opens a new box instead", r == "ok")
    _, r = rpc("we_steal", {"_token": tok[P[3]], "_gift": X, "_version": ver()}); check("Seat 3 steals the same gift (2nd steal)", r == "ok")
    sn = st(P[2]); check("Gift locks after 2 steals with its 3rd owner", gifts(sn)[X]["status"] == "locked" and gifts(sn)[X]["owner_id"] == seat[3]["id"])
    _, r = rpc("we_steal", {"_token": tok[P[2]], "_gift": X, "_version": ver()}); check("Locked gift cannot be stolen", r == "locked")
    _, r = rpc("we_steal", {"_token": tok[P[2]], "_gift": Y, "_version": ver()}); check("Steal chain: seat 2 steals another gift from seat 1", r == "ok")
    check("Chain passes the turn to seat 1 again", st(P[3])["game"]["current_player_id"] == seat[1]["id"])
    # timer expiry + disconnect: seat 1 and seat 4 stay silent past the 15 s timer
    hs = host(); before = hs["game"]["version"]
    for _ in range(9):
        time.sleep(2); st(P[2]); st(P[3])
    hs = host()
    check("Timer expiry opened a random box for seat 1", any(e["kind"] == "timeout_open" and e["actor_id"] == seat[1]["id"] for e in hs["events"]) and hs["game"]["current_player_id"] == seat[4]["id"])
    check("Silent player shows as disconnected to the host", not next(p for p in hs["players"] if p["id"] == seat[4]["id"])["connected"])
    sn = st(P[4]); check("Disconnected player reconnects to the same seat with their key", sn["me"] == seat[4]["id"] and sn["game"]["current_player_id"] == seat[4]["id"])
    check("Reconnected player shows online again", next(p for p in host()["players"] if p["id"] == seat[4]["id"])["connected"])
    _, newtok = rpc("we_new_seat_link", {"_game": gid, "_player": seat[4]["id"]}, A)
    _, r = rpc("we_new_seat_link", {"_game": gid, "_player": seat[4]["id"]}, B); check("Another host cannot issue seat links here", r is None)
    check("Old seat key stops working after a new seat link", rpc("we_state", {"_token": tok[P[4]]})[1] is None)
    tok[P[4]] = newtok; check("New seat link returns to the same seat", st(P[4])["me"] == seat[4]["id"])
    # pause / resume
    _, r = rpc("we_pause", {"_game": gid}, A); check("Host pauses", r == "ok")
    _, r = rpc("we_open", {"_token": tok[P[4]], "_gift": closed(st(P[4]))[0], "_version": ver()}); check("Moves rejected while paused", r == "paused")
    _, r = rpc("we_resume", {"_game": gid}, A); check("Host resumes", r == "ok")
    _, r = rpc("we_open", {"_token": tok[P[4]], "_gift": closed(st(P[4]))[0], "_version": ver()}); check("Seat 4 opens the last turn's box", r == "ok")
    sn = st(P[1]); check("Round ends: seat 1 gets the final swap", sn["game"]["status"] == "final_swap" and sn["game"]["current_player_id"] == seat[1]["id"])
    _, r = rpc("we_final_swap", {"_token": tok[P[1]], "_gift": X, "_version": sn["game"]["version"]}); check("Final swap cannot take a locked gift", r == "locked")
    mine = next(g for g in sn["gifts"] if g["owner_id"] == seat[1]["id"])
    target = next(g for g in sn["gifts"] if g["status"] == "open" and g["owner_id"] not in (None, seat[1]["id"]))
    _, r = rpc("we_final_swap", {"_token": tok[P[2]], "_gift": target["id"], "_version": sn["game"]["version"]}); check("Only seat 1 can make the final swap", r == "not_your_turn")
    _, r = rpc("we_final_swap", {"_token": tok[P[1]], "_gift": target["id"], "_version": sn["game"]["version"]}); check("Final swap accepted", r == "ok")
    sn = st(P[1]); g2 = gifts(sn)
    check("Final swap exchanged the two gifts", g2[target["id"]]["owner_id"] == seat[1]["id"] and g2[mine["id"]]["owner_id"] == target["owner_id"])
    check("Game finished and every player holds exactly one gift", sn["game"]["status"] == "finished" and sorted(g["owner_id"] for g in sn["gifts"] if g["owner_id"]) == sorted(p["id"] for p in sn["players"]))
    _, r = rpc("we_steal", {"_token": tok[P[2]], "_gift": target["id"], "_version": sn["game"]["version"]}); check("No moves after the game ends", r == "not_running")
    # screen
    sc = host()["game"]["screen_code"]; _, scr = rpc("we_screen", {"_code": sc})
    check("Big screen gets no history, no join code after start, no screen code", scr["events"] == [] and scr["game"]["join_code"] is None and scr["game"]["screen_code"] is None)
    check("Wrong screen code rejected", rpc("we_screen", {"_code": "0" * 24})[1] is None)
    # other rooms
    _, hid = rpc("we_create_game", {"_name": "Other room", "_budget_min": None, "_budget_max": None, "_currency": "USD", "_max_players": 3, "_gift_count": 3,
        "_max_steals": 2, "_turn_seconds": 60, "_final_swap": True, "_order_mode": "random"}, B)
    hcode = rpc("we_host_state", {"_game": hid}, B)[1]["game"]["join_code"]
    _, q = rpc("we_join", {"_code": hcode, "_name": "Quique"}); qt = q["token"]
    rpc("we_join", {"_code": hcode, "_name": "Rosa"}); rpc("we_start", {"_game": hid}, B)
    qs = rpc("we_state", {"_token": qt})[1]; check("Other room's player sees only their room", qs["game"]["id"] == hid and "Ana" not in json.dumps(qs))
    _, r = rpc("we_steal", {"_token": qt, "_gift": target["id"], "_version": qs["game"]["version"]}); check("Other room's player cannot touch this room's gifts", r in ("no_gift", "not_your_turn"))
    _, r = rpc("we_describe", {"_token": qt, "_gift": X, "_text": "hack"}); check("Other room's player cannot rename this room's gifts", r == "not_opener")
    check("Other host cannot read this room's state", rpc("we_host_state", {"_game": gid}, B)[1] is None)
    _, r = rpc("we_end", {"_game": gid}, B); check("Other host cannot end this room", r == "forbidden")
    s, rows = req("GET", f"/rest/v1/we_games?id=eq.{gid}", B); check("Other host cannot select this room", s == 200 and rows == [])
    for t_ in ("we_players", "we_gifts", "we_events"):
        s, rows = req("GET", f"/rest/v1/{t_}?select=*", A); check(f"{t_} unreadable directly, even by the host", s >= 400 or rows == [])
        s, rows = req("GET", f"/rest/v1/{t_}?select=*"); check(f"{t_} unreadable by anonymous visitors", s >= 400 or rows == [])
    s, _ = req("PATCH", f"/rest/v1/we_games?id=eq.{gid}", A, {"status": "lobby"}); check("Host cannot rewrite game state directly", host()["game"]["status"] == "finished")
    s, _ = rpc("we_host_state", {"_game": gid}); check("Anonymous visitor cannot call host actions", s >= 400 or _ is None)
    req("DELETE", f"/rest/v1/we_games?id=eq.{hid}", B)
    s, _ = req("DELETE", f"/rest/v1/we_games?id=eq.{gid}", A); check("Host deletes test games (cleanup)", s < 300)

elif sys.argv[1] == "cards":
    # Usage: rls_check.py cards A.json B.json; creates and removes only its own rows.
    SA, SB = [json.load(open(f)) for f in sys.argv[2:4]]
    A, B = SA["access_token"], SB["access_token"]
    design = {"template": "gift", "scheme": "ivory", "accent": "burgundy", "category": "family", "title": "Card security test", "message": "published-X", "recipient": "X", "sender": "", "mediaPath": "", "mediaType": "image"}
    s, cid = rpc("mc_save", {"_id": None, "_draft": design}, A)
    check("Owner creates private card", s == 200 and isinstance(cid, str))
    if s != 200: sys.exit(1)
    other = {**design, "message": "private-Y", "recipient": "Y"}
    _, cy = rpc("mc_save", {"_id": None, "_draft": other}, B)
    try:
        s, rows = req("GET", f"/rest/v1/magic_cards?id=eq.{cid}", B)
        check("B cannot read A's card", s == 200 and rows == [])
        for name, args in [("mc_save", {"_id": cid, "_draft": other}), ("mc_publish", {"_id": cid}), ("mc_regenerate", {"_id": cid}), ("mc_revoke", {"_id": cid}), ("mc_delete", {"_id": cid})]:
            s, _ = rpc(name, args, B); check(f"B cannot call {name} for A", s >= 400)
        s, _ = req("PATCH", f"/rest/v1/magic_cards?id=eq.{cid}", A, {"published": other})
        check("Owner cannot bypass publication RPC", s >= 400)
        s, rows = req("GET", "/rest/v1/magic_card_links?select=*", A)
        check("Raw link registry is unreadable by owner", s >= 400 or rows == [])
        s, rows = req("GET", "/rest/v1/magic_cards?select=*")
        check("Anonymous visitor cannot read card table", s >= 400 or rows == [])
        s, _ = rpc("mc_publish", {"_id": cid})
        check("Anonymous visitor cannot publish", s >= 400)
        _, token = rpc("mc_publish", {"_id": cid}, A)
        _, shared = rpc("mc_read", {"_token": token})
        check("Token exposes only published X, never Y", shared == design and "private-Y" not in json.dumps(shared))
        rpc("mc_save", {"_id": cid, "_draft": {**design, "message": "draft-secret"}}, A)
        _, shared = rpc("mc_read", {"_token": token})
        check("Draft changes do not leak to shared card", shared["message"] == "published-X")
        _, regenerated = rpc("mc_regenerate", {"_id": cid}, A)
        _, old = rpc("mc_read", {"_token": token})
        _, shared = rpc("mc_read", {"_token": regenerated})
        check("Regenerate refuses old link without publishing draft", old is None and shared["message"] == "published-X")
        s, _ = rpc("mc_save", {"_id": cid, "_draft": {**design, "mediaPath": f"{SB['user_id']}/{cy}/secret.jpg"}}, A)
        check("Cannot attach another owner's media path", s >= 400)
        _, token2 = rpc("mc_publish", {"_id": cid}, A)
        _, old = rpc("mc_read", {"_token": token})
        _, shared = rpc("mc_read", {"_token": token2})
        check("Republishing rotates token and publishes draft", old is None and shared["message"] == "draft-secret")
        rpc("mc_revoke", {"_id": cid}, A)
        _, shared = rpc("mc_read", {"_token": token2})
        check("Revoked token rejected", shared is None)
        _, owned = req("GET", f"/rest/v1/magic_cards?id=eq.{cid}", A)
        check("Unpublish clears published content but keeps draft", owned[0]["published"] is None and owned[0]["draft"]["message"] == "draft-secret")
        _, shared = rpc("mc_read", {"_token": "0"*64})
        check("Invented token rejected", shared is None)
    finally:
        s, _ = rpc("mc_delete", {"_id": cid}, A)
        _, rows = req("GET", f"/rest/v1/magic_cards?id=eq.{cid}", A)
        check("Delete test card A", s < 300 and rows == [])
        s, _ = rpc("mc_delete", {"_id": cy}, B)
        _, rows = req("GET", f"/rest/v1/magic_cards?id=eq.{cy}", B)
        check("Delete test card B", s < 300 and rows == [])

elif sys.argv[1] == "myinv":
    # python3 rls_check.py myinv <hostA.json> <guestB.json>: saved invitations stay private to the guest account.
    SA, SB = json.load(open(sys.argv[2])), json.load(open(sys.argv[3])); A, B = SA["access_token"], SB["access_token"]
    s, c = req("POST", "/rest/v1/celebrations", A, {"title": "MyInv test", "starts_at": "2027-12-24T23:00:00Z", "owner_id": SA["user_id"]}, "return=representation")
    cid = c[0]["id"]
    try:
        _, g = req("POST", "/rest/v1/celebration_guests", A, {"celebration_id": cid, "name": "Guest B", "user_id": SB["user_id"]}, "return=representation"); gid = g[0]["id"]
        check("Host cannot attach a guest to another account on insert", g[0]["user_id"] is None)
        req("PATCH", f"/rest/v1/celebration_guests?id=eq.{gid}", A, {"user_id": SB["user_id"]})
        _, r = rpc("my_invitations", {}, B); check("Host cannot attach a guest to another account on update", r == [])
        _, tok = rpc("create_guest_link", {"_guest_id": gid}, A)
        s, r = rpc("claim_invitation", {"_token": tok}); check("Signed-out visitor cannot save an invitation", s >= 400 or r != "ok")
        _, r = rpc("claim_invitation", {"_token": "0" * 64}, B); check("Invented link cannot be saved", r == "invalid")
        _, r = rpc("claim_invitation", {"_token": tok}, B); check("Guest B saves own invitation", r == "ok")
        _, r = rpc("my_invitations", {}, B); check("B sees the saved invitation", len(r) == 1 and r[0]["title"] == "MyInv test")
        _, r = rpc("claim_invitation", {"_token": tok}, A); check("Another account cannot take a saved invitation", r == "taken")
        _, r = rpc("my_invitations", {}, A); check("A does not see B's invitation", r == [])
        _, r = rpc("my_rsvp", {"_guest_id": gid, "_status": "yes"}, A); check("A cannot answer for B", r == "invalid")
        _, r = rpc("my_rsvp", {"_guest_id": gid, "_status": "yes"}, B); check("B answers from the list", r == "ok")
        _, r = rpc("my_invitations", {}, B); check("Answer recorded", r[0]["status"] == "yes")
        rpc("revoke_guest_link", {"_guest_id": gid}, A)
        _, r = rpc("invitation_claim_state", {"_token": tok}, B); check("Revoked link shows no save option", r == "none")
        rpc("unclaim_invitation", {"_guest_id": gid}, A); _, r = rpc("my_invitations", {}, B); check("A cannot remove B's saved invitation", len(r) == 1)
        rpc("unclaim_invitation", {"_guest_id": gid}, B); _, r = rpc("my_invitations", {}, B); check("B removes it from the list", r == [])
    finally:
        s, _ = req("DELETE", f"/rest/v1/celebrations?id=eq.{cid}", A); check("Delete test celebration", s < 300)

elif sys.argv[1] == "admin":
    # python3 rls_check.py admin <owner-admin.json> <ordinary-user.json>; read-only, creates no rows.
    SA, SB = json.load(open(sys.argv[2])), json.load(open(sys.argv[3])); A, B = SA["access_token"], SB["access_token"]
    s, overview = rpc("admin_overview", {}, A)
    check("Owner admin can read the aggregate overview", s == 200 and isinstance(overview, dict) and isinstance(overview.get("totals"), dict))
    check("Overview has real non-negative counts", s == 200 and all(isinstance(v, int) and v >= 0 for v in overview["totals"].values()))
    s, _ = rpc("admin_overview", {}, B); check("Ordinary account cannot read admin overview", s >= 400)
    s, _ = rpc("admin_overview", {}); check("Anonymous visitor cannot read admin overview", s >= 400)
    blob = json.dumps(overview)
    check("Overview exposes no emails, drafts, messages or access codes", all(key not in blob for key in ('email', 'draft', 'message', 'join_code', 'screen_code', 'token')))
    check("Account roles remain read-only through the Data API", req("POST", "/rest/v1/user_roles", B, {"user_id": SB["user_id"], "role": "admin"})[0] >= 400)

elif sys.argv[1] == "bingo":
    # python3 rls_check.py bingo <host.json> <stranger.json>; never prints seat tokens.
    from concurrent.futures import ThreadPoolExecutor
    SA, SB = json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
    A, B = SA["access_token"], SB["access_token"]
    status, gid = rpc("bg_create_game", {"_name": "Bingo security check"}, A)
    if status != 200: raise RuntimeError("Could not create test bingo")
    try:
        _, host = rpc("bg_host_state", {"_game": gid}, A)
        check("Owner reads own bingo", isinstance(host, dict) and host["status"] == "lobby")
        status, rows = req("GET", f"/rest/v1/bg_games?id=eq.{gid}", B)
        check("Stranger cannot read host game", status == 200 and rows == [])
        status, other = rpc("bg_host_state", {"_game": gid}, B)
        check("Stranger cannot read host snapshot", status == 200 and other is None)
        status, _ = rpc("bg_host_step", {"_game": gid, "_action": "start", "_version": 0}, B)
        check("Stranger cannot control game", status >= 400)
        status, _ = req("DELETE", f"/rest/v1/bg_games?id=eq.{gid}", B)
        _, still = rpc("bg_host_state", {"_game": gid}, A)
        check("Stranger cannot delete game", isinstance(still, dict))
        status, _ = rpc("bg_snapshot", {"_game": gid, "_audience": "host", "_player": None})
        check("Internal snapshot cannot be called", status >= 400)
        for token, audience in [(None, "anonymous"), (A, "host"), (B, "stranger")]:
            status, rows = req("GET", f"/rest/v1/bg_players?game_id=eq.{gid}", token)
            check(f"Player rows hidden from {audience}", status >= 400 or rows == [])
        _, r = rpc("bg_host_step", {"_game": gid, "_action": "start", "_version": host["version"]}, A)
        check("Cannot start without players", r == "no_players")
        _, x = rpc("bg_join", {"_code": host["join_code"], "_name": "Ana"})
        _, y = rpc("bg_join", {"_code": host["join_code"], "_name": "Luis"})
        tx, ty = x["token"], y["token"]
        _, dup = rpc("bg_join", {"_code": host["join_code"], "_name": "ana"})
        check("Duplicate player name rejected", dup.get("error") == "name_taken")
        _, px = rpc("bg_state", {"_token": tx}); _, py = rpc("bg_state", {"_token": ty})
        check("Card has 24 unique pictures and free centre", len(px["me"]["card"]) == 25 and px["me"]["card"][12] == -1 and len(set(px["me"]["card"])) == 25)
        check("Seat sees only own card, never keys", "card" not in json.dumps(px["players"]) and "token_hash" not in json.dumps(px) and px["me"]["id"] != py["me"]["id"])
        _, invalid = rpc("bg_state", {"_token": "0" * 64}); check("Invented seat rejected", invalid is None)
        _, host = rpc("bg_host_state", {"_game": gid}, A)
        _, r = rpc("bg_host_step", {"_game": gid, "_action": "start", "_version": host["version"]}, A)
        check("Starts with players", r == "ok")
        _, r = rpc("bg_host_step", {"_game": gid, "_action": "draw", "_version": host["version"]}, A)
        check("Stale draw cannot change result", r == "stale")
        _, late = rpc("bg_join", {"_code": host["join_code"], "_name": "Late"})
        check("Join after start refused", late.get("error") == "started")
        _, r = rpc("bg_mark", {"_token": tx, "_cell": 0}); check("Uncalled picture refused", r == "not_drawn")
        _, r = rpc("bg_claim", {"_token": tx}); check("False bingo rejected", r == "no_line")
        for _ in range(40):
            _, host = rpc("bg_host_state", {"_game": gid}, A)
            _, r = rpc("bg_host_step", {"_game": gid, "_action": "draw", "_version": host["version"]}, A)
            if r != "ok": raise RuntimeError("Draw failed")
        _, host = rpc("bg_host_state", {"_game": gid}, A)
        check("Exactly 40 unique server draws", len(host["drawn"]) == 40 and sorted(host["drawn"]) == list(range(40)))
        _, r = rpc("bg_host_step", {"_game": gid, "_action": "draw", "_version": host["version"]}, A)
        check("No 41st draw", r == "deck_empty")
        with ThreadPoolExecutor(max_workers=2) as pool:
            marks = list(pool.map(lambda cell: rpc("bg_mark", {"_token": tx, "_cell": cell})[1], [0,1,2,3,4]))
        check("Concurrent distinct marks not lost", marks == ["ok"] * 5)
        with ThreadPoolExecutor(max_workers=2) as pool:
            claims = list(pool.map(lambda _: rpc("bg_claim", {"_token": tx})[1], range(2)))
        check("Concurrent bingo is awarded exactly once", sorted(claims) == ["already", "ok"])
        _, px = rpc("bg_state", {"_token": tx}); check("Winner has first place", px["me"]["rank"] == 1)
        for cell in [0,1,2,3,4]: rpc("bg_mark", {"_token": ty, "_cell": cell})
        _, r = rpc("bg_claim", {"_token": ty}); _, py = rpc("bg_state", {"_token": ty})
        check("Second valid winner has second place", r == "ok" and py["me"]["rank"] == 2)
        _, screen = rpc("bg_screen", {"_code": host["screen_code"]})
        check("Screen never exposes seats or active join code", screen["me"] is None and screen["join_code"] is None and screen["screen_code"] is None and "token_hash" not in json.dumps(screen))
        _, host = rpc("bg_host_state", {"_game": gid}, A)
        _, r = rpc("bg_host_step", {"_game": gid, "_action": "end", "_version": host["version"]}, A)
        _, r = rpc("bg_mark", {"_token": ty, "_cell": 5}); check("Finished game cannot be marked", r == "closed")
    finally:
        status, _ = req("DELETE", f"/rest/v1/bg_games?id=eq.{gid}", A)
        _, rows = req("GET", f"/rest/v1/bg_games?id=eq.{gid}", A)
        _, state = rpc("bg_state", {"_token": tx})
        check("Test game and seats deleted", status < 300 and rows == [] and state is None)

elif sys.argv[1] == "party":
    from concurrent.futures import ThreadPoolExecutor
    A = json.load(open(sys.argv[2]))["access_token"]; B = json.load(open(sys.argv[3]))["access_token"]
    ids = []; seats = []
    try:
        for mode, config in [("wheel", [f"Challenge {i}" for i in range(8)]), ("voting", [{"prompt":"Choose", "options":["A","B"]}, {"prompt":"Next", "options":["C","D"]}])]:
            code, gid = rpc("pg_create", {"_mode":mode,"_name":"Party security " + mode,"_config":config}, A)
            if code != 200: raise RuntimeError("Could not create test room")
            ids.append(gid)
            _, h = rpc("pg_host", {"_game":gid}, A)
            check(mode + " owner can read", isinstance(h,dict) and h["status"] == "lobby")
            for invalid_code in [None, "", "0" * 24, "z" * 24, h["screen_code"].upper(), h["screen_code"][:-1], h["screen_code"] + "0", gid, h["join_code"]]:
                status, rejected = rpc("pg_screen", {"_code":invalid_code})
                check(mode + " screen rejects invalid or non-screen capability", status == 200 and rejected is None)
            for viewer in [None, B]:
                status, display = rpc("pg_screen", {"_code":h["screen_code"]}, viewer)
                check(mode + " valid screen capability grants only this lobby", status == 200 and isinstance(display,dict) and display["id"] == gid and display["join_code"] == h["join_code"] and display["screen_code"] is None and display["me"] is None)
                check(mode + " screen top-level fields explicitly limited", isinstance(display,dict) and set(display) == {"id","name","mode","status","version","index","total","join_code","screen_code","me","players","round"})
            status, rows = req("GET", f"/rest/v1/pg_games?id=eq.{gid}", B)
            check(mode + " stranger cannot read room", status == 200 and rows == [])
            _, other = rpc("pg_host", {"_game":gid}, B); check(mode + " stranger cannot read host snapshot", other is None)
            status, _ = rpc("pg_step", {"_game":gid,"_action":"start","_version":0}, B)
            check(mode + " stranger cannot control", status >= 400)
            req("DELETE", f"/rest/v1/pg_games?id=eq.{gid}", B)
            _, still = rpc("pg_host", {"_game":gid}, A); check(mode + " stranger cannot delete", isinstance(still,dict))
            status, _ = rpc("pg_snapshot", {"_game":gid,"_audience":"host","_player":None})
            check(mode + " internal snapshot inaccessible", status >= 400)
            for table in ["pg_players","pg_rounds","pg_votes"]:
                status, rows = req("GET", "/rest/v1/" + table + "?select=*", A)
                check(mode + " private " + table + " hidden", status >= 400 or rows == [])
            _, r = rpc("pg_step", {"_game":gid,"_action":"start","_version":h["version"]}, A); check(mode + " start requires players", r == "no_players")
            _, x = rpc("pg_join", {"_code":h["join_code"],"_name":"Ana"}); _, y = rpc("pg_join", {"_code":h["join_code"],"_name":"Luis"})
            tx, ty = x["token"], y["token"]; seats.extend([tx,ty])
            _, dup = rpc("pg_join", {"_code":h["join_code"],"_name":"ana"}); check(mode + " duplicate name rejected", dup.get("error") == "name_taken")
            _, invalid = rpc("pg_state", {"_token":"0"*64}); check(mode + " invented seat rejected", invalid is None)
            _, h = rpc("pg_host", {"_game":gid}, A)
            _, r = rpc("pg_step", {"_game":gid,"_action":"start","_version":h["version"]}, A); check(mode + " starts", r == "ok")
            _, late = rpc("pg_join", {"_code":h["join_code"],"_name":"Late"}); check(mode + " late join rejected", late.get("error") == "started")
            _, r = rpc("pg_step", {"_game":gid,"_action":"end","_version":h["version"]}, A); check(mode + " stale move rejected", r == "stale")
            if mode == "wheel":
                _, h = rpc("pg_host", {"_game":gid}, A)
                _, r = rpc("pg_step", {"_game":gid,"_action":"spin","_version":h["version"]}, A)
                _, h = rpc("pg_host", {"_game":gid}, A)
                check("Wheel result is valid server segment and exact configured challenge", r == "ok" and 0 <= h["round"]["segment"] < 8 and h["round"]["prompt"] == config[h["round"]["segment"]])
                _, px = rpc("pg_state", {"_token":tx}); check("First wheel turn is first player", h["round"]["player_id"] == px["me"]["id"])
                _, r = rpc("pg_step", {"_game":gid,"_action":"spin","_version":h["version"]}, A); check("Cannot spin over unresolved challenge", r == "unresolved")
                version=h["version"]
                with ThreadPoolExecutor(max_workers=2) as pool:
                    values=list(pool.map(lambda _:rpc("pg_step", {"_game":gid,"_action":"complete","_version":version}, A)[1],range(2)))
                check("Concurrent completion awards once", sorted(values) == ["ok","stale"])
                _, px=rpc("pg_state", {"_token":tx}); check("Completed challenge awards exactly 100", px["me"]["score"] == 100)
                _, h=rpc("pg_host", {"_game":gid},A);rpc("pg_step", {"_game":gid,"_action":"spin","_version":h["version"]},A)
                _, h=rpc("pg_host", {"_game":gid},A); _, py=rpc("pg_state", {"_token":ty})
                check("Second wheel turn goes to second player", h["round"]["player_id"] == py["me"]["id"])
                rpc("pg_step", {"_game":gid,"_action":"skip","_version":h["version"]},A)
                _, py=rpc("pg_state", {"_token":ty});check("Skip awards zero", py["me"]["score"] == 0 and py["round"]["awarded"] == 0)
            else:
                _, h=rpc("pg_host", {"_game":gid},A); rid=h["round"]["id"]
                _, r=rpc("pg_vote", {"_token":tx,"_round":rid,"_choice":8}); check("Out of range vote rejected", r == "invalid")
                with ThreadPoolExecutor(max_workers=2) as pool:
                    values=list(pool.map(lambda choice:rpc("pg_vote", {"_token":tx,"_round":rid,"_choice":choice})[1],[0,1]))
                check("Concurrent votes counted only once", sorted(values) == ["already","ok"])
                rpc("pg_vote", {"_token":ty,"_round":rid,"_choice":1})
                _, px=rpc("pg_state", {"_token":tx}); _, py=rpc("pg_state", {"_token":ty}); _, h=rpc("pg_host", {"_game":gid},A)
                check("Only own choice exposed, counts hidden until reveal", px["me"]["choice"] in [0,1] and py["me"]["choice"] == 1 and px["round"]["counts"] is None and h["round"]["counts"] is None and all("choice" not in p for p in px["players"]))
                _, display = rpc("pg_screen", {"_code":h["screen_code"]})
                check("Public screen hides vote totals before reveal", display["round"]["counts"] is None and display["round"]["voted"] == 2)
                rpc("pg_step", {"_game":gid,"_action":"reveal","_version":h["version"]},A)
                _, px=rpc("pg_state", {"_token":tx}); check("Revealed totals equal actual two votes", sum(px["round"]["counts"]) == 2 and px["round"]["resolved"])
                _, display = rpc("pg_screen", {"_code":h["screen_code"]})
                check("Public screen preserves revealed totals and current options", sum(display["round"]["counts"]) == 2 and display["round"]["options"] == ["A","B"])
                _, r=rpc("pg_vote", {"_token":tx,"_round":rid,"_choice":0});check("Closed voting rejects changes", r == "closed")
                _, h=rpc("pg_host", {"_game":gid},A);rpc("pg_step", {"_game":gid,"_action":"next","_version":h["version"]},A)
                _, px=rpc("pg_state", {"_token":tx});check("Next poll starts with no previous choice", px["index"] == 1 and px["me"]["choice"] is None)
                _, r=rpc("pg_vote", {"_token":tx,"_round":rid,"_choice":0});check("Old poll cannot be answered", r == "closed")
            _, h=rpc("pg_host", {"_game":gid},A); _, screen=rpc("pg_screen", {"_code":h["screen_code"]})
            check(mode + " screen has no seat keys or active codes", screen["me"] is None and screen["join_code"] is None and screen["screen_code"] is None and "token_hash" not in json.dumps(screen))
            check(mode + " screen player fields explicitly limited", len(screen["players"]) == 2 and all(set(p) == {"id","name","score"} for p in screen["players"]))
            check(mode + " screen round fields explicitly limited", set(screen["round"]) == {"id","prompt","options","segment","player_id","resolved","awarded","voted","counts"})
            if mode == "wheel":
                check("Wheel screen omits full challenge configuration", screen["round"]["options"] == [] and screen["round"]["prompt"] == h["round"]["prompt"] and screen["round"]["segment"] == h["round"]["segment"])
            _, rejected = rpc("pg_screen", {"_code":tx})
            check(mode + " player seat cannot grant screen access", rejected is None)
        own_status, screens=rpc("party_screens",{},A); other_status, theirs=rpc("party_screens",{},B)
        if own_status == 200:
            check("TV list contains own rooms only", all(gid in [r["id"] for r in screens] for gid in ids) and (other_status >= 400 or not any(r["id"] in ids for r in theirs)))
        else:
            check("Free host cannot bypass Premium TV list", own_status == 403 and "billing_premium_required" in str(screens))
        _, standings_data=rpc("party_leaderboards",{},A); _, other=rpc("party_leaderboards",{},B)
        room=next((r for r in standings_data if r["id"]==ids[0]),None)
        check("Leaderboards show real 100 points, no stranger results", room is not None and room["players"][0]["score"]==100 and not any(r["id"] in ids for r in other))
        for function in ["party_screens","party_leaderboards"]:
            status,_=rpc(function,{});check("Anonymous cannot read " + function,status>=400)
        status,_=rpc("pg_create",{"_mode":"wheel","_name":"Invalid","_config":["Only one"]},A);check("Server rejects wheel without eight challenges",status>=400)
    finally:
        for gid in ids:
            status,_=req("DELETE",f"/rest/v1/pg_games?id=eq.{gid}",A);_,rows=req("GET",f"/rest/v1/pg_games?id=eq.{gid}",A);check("Test room deleted",status<300 and rows==[])
        for seat in seats:
            _,state=rpc("pg_state",{"_token":seat});check("Deleted seat no longer reads data",state is None)

elif sys.argv[1] == "traditions":
    import time, datetime as dt
    sess=[json.load(open(f)) for f in sys.argv[2:5]]; A,B,C=[x["access_token"] for x in sess]
    cid=None
    try:
        _, c = req("POST", "/rest/v1/celebrations", A, {"title":"Phase 3 security","starts_at":"2027-12-24T23:00:00Z","owner_id":sess[0]["user_id"],"timezone":"UTC"}, "return=representation"); cid=c[0]["id"]
        _, g = req("POST", "/rest/v1/celebration_guests", A, {"celebration_id":cid,"name":"Guest B"}, "return=representation")
        _, tok = rpc("create_guest_link", {"_guest_id":g[0]["id"]}, A); _, r = rpc("claim_invitation", {"_token":tok}, B)
        check("Guest links invitation", r == "ok")
        check("Guest sees celebration space; stranger does not", any(x["id"]==cid for x in rpc("jg_spaces",{},B)[1]) and not any(x["id"]==cid for x in rpc("jg_spaces",{},C)[1]))
        s,_=req("POST","/rest/v1/jg_wishes",B,{"celebration_id":cid,"author_id":sess[1]["user_id"],"kind":"wish","message":"Paz"}); check("Guest hangs wish", s<300)
        s,_=req("POST","/rest/v1/jg_wishes",C,{"celebration_id":cid,"author_id":sess[2]["user_id"],"kind":"wish","message":"x"}); check("Stranger cannot hang wish", s>=400)
        s,_=req("POST","/rest/v1/jg_wishes",B,{"celebration_id":cid,"author_id":sess[0]["user_id"],"kind":"wish","message":"x"}); check("Cannot impersonate author", s>=400)
        _, tree=rpc("jg_tree",{"_cid":cid},A); check("Host reads tree", len(tree)==1 and tree[0]["mine"] is False)
        check("Stranger tree hidden", rpc("jg_tree",{"_cid":cid},C)[1] is None and req("GET",f"/rest/v1/jg_wishes?celebration_id=eq.{cid}",C)[1]==[])
        check("Anonymous tree denied", rpc("jg_tree",{"_cid":cid})[0]>=400)
        req("DELETE",f"/rest/v1/jg_wishes?id=eq.{tree[0]['id']}",C); check("Stranger cannot delete wish", len(rpc("jg_tree",{"_cid":cid},A)[1])==1)
        s,_=rpc("jg_capsule_create",{"_cid":cid,"_title":"x","_opens_at":"2099-01-01T00:00:00Z"},B); check("Guest cannot create capsule", s>=400)
        s,_=rpc("jg_capsule_create",{"_cid":cid,"_title":"x","_opens_at":"2000-01-01T00:00:00Z"},A); check("Past opening rejected", s>=400)
        opens=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(seconds=8)).isoformat()
        _, cap=rpc("jg_capsule_create",{"_cid":cid,"_title":"Soon","_opens_at":opens},A)
        s,_=rpc("jg_capsule_add",{"_capsule":cap,"_message":"Secreto futuro"},B); check("Guest seals message", s==200)
        s,_=rpc("jg_capsule_add",{"_capsule":cap,"_message":"x"},C); check("Stranger cannot add to capsule", s>=400)
        _, st=rpc("jg_capsule_state",{"_cid":cid},A); check("Host cannot read sealed message", st[0]["locked"] and st[0]["entries"] is None and "Secreto" not in json.dumps(st))
        s,rows=req("GET","/rest/v1/jg_capsule_entries?select=*",A); check("Entries table not directly readable", s>=400 or rows==[])
        time.sleep(9)
        _, st=rpc("jg_capsule_state",{"_cid":cid},B); check("Opens after date with real message", not st[0]["locked"] and st[0]["entries"][0]["message"]=="Secreto futuro")
        s,_=rpc("jg_capsule_add",{"_capsule":cap,"_message":"late"},B); check("Opened capsule refuses additions", s>=400)
        _, cal=rpc("jg_advent_create",{"_cid":cid,"_title":"Future","_year":2100},A)
        rpc("jg_advent_save",{"_calendar":cal,"_day":1,"_title":"Uno","_message":"Sorpresa futura"},A)
        _, r=rpc("jg_advent_open",{"_calendar":cal,"_day":1},B); check("Future door locked", r=={"error":"locked"})
        _, st=rpc("jg_advent_state",{"_cid":cid},B); check("Guest cannot preview locked surprise", st["doors"][0]["message"] is None and "futura" not in json.dumps(st))
        s,_=rpc("jg_advent_save",{"_calendar":cal,"_day":2,"_title":"x","_message":"y"},B); check("Guest cannot edit doors", s>=400)
        s,rows=req("GET","/rest/v1/jg_advent_doors?select=*",B); check("Doors table not directly readable", s>=400 or rows==[])
        req("DELETE",f"/rest/v1/jg_advent_calendars?id=eq.{cal}",A)
        _, cal=rpc("jg_advent_create",{"_cid":cid,"_title":"Past","_year":2020},A)
        rpc("jg_advent_save",{"_calendar":cal,"_day":3,"_title":"Tres","_message":"Hola"},A)
        _, r=rpc("jg_advent_open",{"_calendar":cal,"_day":3},B); check("Available door opens", r.get("message")=="Hola")
        _, r=rpc("jg_advent_open",{"_calendar":cal,"_day":4},B); check("Unprepared door gives nothing", r=={"error":"empty"})
        s,_=rpc("jg_advent_open",{"_calendar":cal,"_day":3},C); check("Stranger cannot open door", s>=400)
        _, st=rpc("jg_advent_state",{"_cid":cid},B); check("Opening persists only for opener", st["doors"][2]["opened"] and rpc("jg_advent_state",{"_cid":cid},A)[1]["doors"][2]["opened"] is False)
        _, r=rpc("jg_advent_save",{"_calendar":cal,"_day":3,"_title":"Changed","_message":"z"},A); check("Opened surprise cannot be rewritten", r=="opened")
    finally:
        if cid:
            s,_=req("DELETE",f"/rest/v1/celebrations?id=eq.{cid}",A); check("Test celebration deleted with Phase 3 data", s<300 and req("GET",f"/rest/v1/celebrations?id=eq.{cid}",A)[1]==[])


elif sys.argv[1] == "billing":
    S = [json.load(open(f)) for f in sys.argv[2:4]]
    A, B = [x["access_token"] for x in S]
    aid = S[0]["user_id"]
    cid = None
    try:
        s, rows = req("GET", "/rest/v1/billing_entitlements?select=*", A)
        check("Only own billing rows are readable", s == 200 and all(r["user_id"] == aid for r in rows))
        s, _ = req("POST", "/rest/v1/billing_entitlements", A, {"user_id": aid, "premium": True, "valid_until": "2099-01-01T00:00:00Z"})
        check("Browser cannot forge Premium", s >= 400)
        s, _ = rpc("billing_has_premium", {"_user": aid}, A)
        check("Private helper not directly callable", s >= 400)
        s, _ = req("GET", "/rest/v1/billing_entitlements?select=*")
        check("Anonymous cannot read billing", s >= 400)
        s, c = req("POST", "/rest/v1/celebrations", A, {"title": "Billing security test", "owner_id": aid, "starts_at": "2098-12-24T23:00:00Z"}, "return=representation")
        check("Free first future celebration allowed", s == 201)
        if s != 201: raise RuntimeError("Could not set up test celebration")
        cid = c[0]["id"]
        s, _ = req("POST", "/rest/v1/celebrations", A, {"title": "Billing second", "owner_id": aid, "starts_at": "2098-12-25T23:00:00Z"})
        check("Free second future celebration blocked", s >= 400)
        s, _ = req("POST", "/rest/v1/celebration_invitations", A, {"celebration_id": cid, "draft": {"template": "winter_wreath"}}, "return=representation")
        check("Free can preview premium draft", s == 201)
        s, _ = req("PATCH", f"/rest/v1/celebration_invitations?celebration_id=eq.{cid}", A, {"published": {"template": "winter_wreath"}})
        check("Free cannot publish premium template", s >= 400)
        for template in ("magic_envelope", "gift_box", "golden_ticket", "luxury"):
            s, _ = req("PATCH", f"/rest/v1/celebration_invitations?celebration_id=eq.{cid}", A, {"published": {"template": template}})
            check(f"Original template {template} stays free", s < 300)
        s, _ = rpc("party_screens", {}, A)
        check("Free cannot bypass Party TV gate", s >= 400)
        s, rows = req("GET", f"/rest/v1/billing_entitlements?user_id=eq.{aid}", B)
        check("Other account cannot read billing state", s == 200 and rows == [])
        s, _ = req("POST", "/rest/v1/photo_cleanup_jobs", A, {"owner_id": aid, "bucket": "we-photos", "folder": cid})
        check("Browser cannot forge photo cleanup job", s >= 400)
    finally:
        if cid:
            s, _ = req("DELETE", f"/rest/v1/celebrations?id=eq.{cid}", A)
            check("Test celebration deleted", s < 300)
            s, jobs = req("GET", f"/rest/v1/photo_cleanup_jobs?folder=eq.{cid}", A)
            check("Actual deletion creates durable cleanup job", s == 200 and len(jobs) == 1 and jobs[0]["owner_id"] == aid)
            s, rows = req("GET", f"/rest/v1/photo_cleanup_jobs?folder=eq.{cid}", B)
            check("Other account cannot see cleanup job", s == 200 and rows == [])


elif sys.argv[1] == "billing-premium":
    S = json.load(open(sys.argv[2])); A = S["access_token"]; ids = []
    try:
        for index in range(2):
            code, c = req("POST", "/rest/v1/celebrations", A, {"owner_id": S["user_id"], "title": f"Premium fixture {index}", "starts_at": "2099-01-01T00:00:00Z"}, "return=representation")
            check(f"Verified premium permits future celebration {index+1}", code == 201)
            if code == 201: ids.append(c[0]["id"])
        if len(ids) != 2: raise RuntimeError("Premium fixture missing or expired")
        for template in ("winter_wreath", "candlelight", "snowflakes", "starlight"):
            code, _ = req("POST", "/rest/v1/celebration_invitations?on_conflict=celebration_id", A, {"celebration_id": ids[0], "draft": {"template": template}, "published": {"template": template}}, "resolution=merge-duplicates,return=representation")
            check(f"Verified Premium permits {template}", code < 300)
        code, _ = rpc("party_screens", {}, A)
        check("Verified Premium permits full Party TV selector", code == 200)
        code, _ = req("PATCH", f"/rest/v1/billing_entitlements?user_id=eq.{S['user_id']}", A, {"expires_at": "2099-01-01T00:00:00Z"})
        check("Browser cannot extend Premium expiry", code >= 400)
    finally:
        for cid in ids:
            code, _ = req("DELETE", f"/rest/v1/celebrations?id=eq.{cid}", A)
            check("Premium fixture celebration removed", code < 300)

elif sys.argv[1] == "santa-messages":
    # usage: RLS_TARGET=local rls_check.py santa-messages A B C D M  (A organizes; B,C,D take part; D and M hold the moderator role)
    S = [json.load(open(f)) for f in sys.argv[2:7]]
    A, B, C, D, M = [x["access_token"] for x in S]
    tok = {"B": B, "C": C, "D": D}
    import uuid
    k = lambda: str(uuid.uuid4())
    s, g = req("POST", "/rest/v1/ss_groups", A, {"owner_id": S[0]["user_id"], "name": "RLS messages", "budget_min": 10, "budget_max": 30}, "return=representation")
    gid, code = g[0]["id"], g[0]["join_code"]
    try:
        for n in ("B", "C", "D"): rpc("ss_join", {"_code": code, "_display_name": n}, tok[n])
        _, r = rpc("ss_msg_send", {"_group": gid, "_body": "early", "_client_key": k()}, B); check("No messages before the draw", r.get("error") == "not_drawn")
        s, _ = rpc("ss_msg_send", {"_group": gid, "_body": "x", "_client_key": k()}); check("Signed-out visitor cannot send", s >= 400)
        _, r = rpc("ss_msg_send", {"_group": gid, "_body": "x", "_client_key": k()}, M); check("Non-participant cannot send", r.get("error") == "not_participant")
        rpc("ss_run_draw", {"_group": gid}, A)
        _, parts = req("GET", f"/rest/v1/ss_participants?group_id=eq.{gid}&select=id,display_name", A); ids = {p["display_name"]: p["id"] for p in parts}
        rec = {}
        for n in tok:
            _, rows = req("GET", f"/rest/v1/ss_assignments?group_id=eq.{gid}", tok[n]); rec[n] = next(x for x, v in ids.items() if v == rows[0]["receiver_id"])
        key = k()
        _, r1 = rpc("ss_msg_send", {"_group": gid, "_body": "Hola de tu amigo secreto", "_client_key": key}, B)
        _, r2 = rpc("ss_msg_send", {"_group": gid, "_body": "Hola de tu amigo secreto", "_client_key": key}, B)
        check("Send is pending and idempotent per client key", r1.get("status") == "pending" and r2.get("duplicate") is True and r2["id"] == r1["id"])
        R = rec["B"]; others = [n for n in tok if n not in ("B", R)]
        _, inbox = rpc("ss_msg_inbox", {"_group": gid}, tok[R]); check("Pending message not delivered", inbox == [])
        s, rows = req("GET", "/rest/v1/ss_messages?select=*", A); check("Organizer cannot read messages table", s >= 400 or rows == [])
        s, rows = req("GET", "/rest/v1/ss_messages?select=*", tok[R]); check("Receiver cannot read raw messages table", s >= 400 or rows == [])
        s, rows = req("GET", "/rest/v1/ss_message_audit?select=*", M); check("Audit unreadable from the browser, even by moderators", s >= 400 or rows == [])
        s, _ = rpc("ss_mod_queue", {}, A); check("Organizer (not moderator) cannot open the queue", s >= 400)
        _, am = rpc("ss_am_moderator", {}, A); check("ss_am_moderator false for organizer", am is False)
        s, _ = rpc("ss_is_moderator", {"_uid": S[4]["user_id"]}, A); check("No RPC to look up another user's moderator role", s >= 400)
        _, q = rpc("ss_mod_queue", {"_group": gid}, M)
        item = next((x for x in q if x["id"] == r1["id"]), None)
        check("Moderator queue shows the message without names or pairs", item is not None and not ({"giver_id", "receiver_id", "display_name"} & set(item)))
        _, q = rpc("ss_mod_queue", {"_limit": 1000}, M); check("Queue page size capped at 50", isinstance(q, list) and len(q) <= 50)
        # D is moderator AND participant: never sees own conversations
        _, dkey = rpc("ss_msg_send", {"_group": gid, "_body": "mensaje de D", "_client_key": k()}, D)
        _, qd = rpc("ss_mod_queue", {"_group": gid}, D)
        qids = {x["id"] for x in qd}
        to_d = R == "D"
        check("Participant-moderator queue excludes own sent message", dkey["id"] not in qids)
        check("Participant-moderator queue excludes messages addressed to them", (r1["id"] not in qids) if to_d else True)
        _, own = rpc("ss_mod_act", {"_message": dkey["id"], "_action": "approve", "_version": 1}, D); check("Moderator cannot approve own message", own == "own")
        if to_d:
            _, own2 = rpc("ss_mod_act", {"_message": r1["id"], "_action": "approve", "_version": 1}, D); check("Moderator cannot approve message addressed to them", own2 == "own")
        out = []
        th = [threading.Thread(target=lambda: out.append(rpc("ss_mod_act", {"_message": r1["id"], "_action": "approve", "_version": 1}, M)[1])) for _ in range(4)]
        [t.start() for t in th]; [t.join() for t in th]
        check("Concurrent approvals: exactly one wins, others conflict", out.count("ok") == 1 and out.count("conflict") == 3)
        _, inbox = rpc("ss_msg_inbox", {"_group": gid}, tok[R])
        check("Approved message delivered to the server-chosen receiver, no sender data", len(inbox) == 1 and set(inbox[0]) == {"id", "body", "approved_at"})
        for n in others:
            _, ib = rpc("ss_msg_inbox", {"_group": gid}, tok[n]); check(f"{n} does not receive B's message", all(x["id"] != r1["id"] for x in ib))
        _, ib = rpc("ss_msg_inbox", {"_group": gid}, A); check("Organizer has no inbox in the group", ib == [])
        _, rr = rpc("ss_msg_report", {"_message": r1["id"]}, tok[others[0]]); check("Only the receiver can report", rr == "not_found")
        _, rr = rpc("ss_msg_report", {"_message": r1["id"]}, tok[R]); _, inbox = rpc("ss_msg_inbox", {"_group": gid}, tok[R])
        check("Report hides the message and returns it to review", rr == "ok" and inbox == [])
        _, q = rpc("ss_mod_queue", {"_group": gid}, M); check("Reported message back in queue", any(x["id"] == r1["id"] and x["status"] == "reported" for x in q))
        _, r = rpc("ss_msg_send", {"_group": gid, "_body": "<b>hola</b>", "_client_key": k()}, C); check("Markup rejected", r.get("error") == "html")
        _, r = rpc("ss_msg_send", {"_group": gid, "_body": "a" * 1001, "_client_key": k()}, C); check("Over 1000 characters rejected", r.get("error") == "too_long")
        res = [rpc("ss_msg_send", {"_group": gid, "_body": f"m{i}", "_client_key": k()}, C)[1] for i in range(4)]
        check("Pending limit: 4th message refused", [x.get("status") for x in res[:3]] == ["pending"] * 3 and res[3].get("error") == "pending_limit")
        _, sent_before = rpc("ss_msg_sent", {"_group": gid}, C)
        rpc("ss_reopen", {"_group": gid}, A); rpc("ss_run_draw", {"_group": gid}, A)
        _, sent_after = rpc("ss_msg_sent", {"_group": gid}, C); _, q = rpc("ss_mod_queue", {"_group": gid}, M)
        allib = sum(len(rpc("ss_msg_inbox", {"_group": gid}, tok[n])[1]) for n in tok)
        check("Redraw: previous messages leave sent list, queue and inboxes", len(sent_before) == 3 and sent_after == [] and q == [] and allib == 0)
        _, st = rpc("ss_mod_act", {"_message": res[0]["id"], "_action": "approve", "_version": 1}, M); check("Redraw: old message cannot be approved", st == "stale")
        _, r = rpc("ss_msg_send", {"_group": gid, "_body": "nueva ronda", "_client_key": k()}, C); check("Redraw: limit counts only the current draw", r.get("status") == "pending")
    finally:
        s, _ = req("DELETE", f"/rest/v1/ss_groups?id=eq.{gid}", A); check("Test group removed (cleanup)", s < 300)

sys.exit(0 if all(ok for _, ok in results) else 1)
