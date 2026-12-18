"""End-to-end API smoke test for the Hisaab MVP backend."""
import json, sys, time, urllib.request, urllib.error, uuid, re, pathlib

BASE = "http://127.0.0.1:8000/api"
ENV = pathlib.Path(sys.argv[1]).read_text()
ADMIN_EMAIL = re.search(r"^SUPER_ADMIN_EMAIL=(.*)$", ENV, re.M).group(1).strip()
ADMIN_PW = re.search(r"^SUPER_ADMIN_PASSWORD=(.*)$", ENV, re.M).group(1).strip()
fails = 0

def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Accept", "application/json"); req.add_header("Content-Type", "application/json")
    if token: req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw)
        except Exception: return e.code, raw[:300]

def check(name, cond, extra=""):
    global fails
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {extra}"))
    if not cond: fails += 1

s, b = call("GET", "/health"); check("health ok", s == 200 and b["database"] == "ok", b)
s, b = call("GET", "/dashboard"); check("unauthenticated -> 401", s == 401, (s, b))

tag = uuid.uuid4().hex[:6]
reg = {"business_name": "Ahmed Traders", "name": "Ahmed Khan", "email": f"owner{tag}@example.test", "phone": "+92 300 1234567",
       "province": "Sindh", "password": "Secret12345", "password_confirmation": "Secret12345"}
s, b = call("POST", "/register", {**reg, "password_confirmation": "nope"}); check("register mismatch -> 422", s == 422, (s, b))
s, b = call("POST", "/register", {**reg, "phone": "abc"}); check("register bad phone -> 422", s == 422, (s, b))
s, b = call("POST", "/register", reg); check("register -> 201", s == 201 and b.get("token"), (s, b)); T = b["token"]
s, b = call("POST", "/register", reg); check("duplicate email -> 422", s == 422, (s, b))
s, b = call("POST", "/login", {"email": reg["email"], "password": "wrong-pass"}); check("bad login -> 422", s == 422, (s, b))
s, b = call("POST", "/login", {"email": reg["email"].upper(), "password": reg["password"]}); check("login (case-insensitive email)", s == 200 and b.get("token"), (s, b))
s, b = call("GET", "/me", token=T); check("me has tenant", s == 200 and b["user"]["tenant"]["name"] == "Ahmed Traders", b)

s, b = call("GET", "/dashboard", token=T); check("empty dashboard", s == 200 and b["kpis"]["sales_this_month"] == 0 and len(b["trend"]) == 6, b)

s, b = call("PUT", "/business", {"legal_name": "Ahmed Traders (Pvt) Ltd", "ntn": "1234567-8", "address": "Shahrah-e-Faisal, Karachi", "city": "Karachi", "province": "Sindh"}, T)
check("update business", s == 200 and b["ntn"] == "1234567-8", (s, b))
s, b = call("PUT", "/business", {"legal_name": "X", "ntn": "12"}, T); check("bad NTN -> 422", s == 422, (s, b))

s, b = call("POST", "/customers", {"name": "Bad NTN Co", "ntn": "999"}, T); check("customer bad ntn -> 422", s == 422, (s, b))
s, b = call("POST", "/customers", {"name": "Karachi Steel Works", "ntn": "7654321-0", "phone": "021-35551234", "city": "Karachi"}, T)
check("create customer", s == 201, (s, b)); CUST = b["id"]
s, b = call("POST", "/products", {"name": "Steel pipe 2in", "uom": "pcs", "unit_price": 1250, "tax_rate": 18, "sale_type": "goods", "hs_code": "7306.3000"}, T)
check("create product", s == 201, (s, b)); PROD = b["id"]
s, b = call("PATCH", f"/products/{PROD}", {"unit_price": 1300}, T); check("partial product update", s == 200 and float(b["unit_price"]) == 1300, (s, b))
s, b = call("GET", "/customers?search=steel", token=T); check("customer search", s == 200 and b["total"] == 1, b)

inv = {"customer_id": CUST, "issue_date": time.strftime("%Y-%m-%d"), "due_date": time.strftime("%Y-%m-%d"),
       "items": [{"product_id": PROD, "description": "Steel pipe 2in", "quantity": 40, "unit_price": 1250, "tax_rate": 18},
                 {"description": "Installation service", "quantity": 1, "unit_price": 15000, "tax_rate": 15}]}
s, b = call("POST", "/invoices", inv, T); check("create draft (no number yet)", s == 201 and b["invoice_number"] is None and b["status"] == "draft", (s, b))
INV = b["id"]; check("totals correct", b["grand_total"] == "76250.00" and b["tax_total"] == "11250.00", b.get("grand_total"))
inv["items"][0]["quantity"] = 20
s, b = call("PUT", f"/invoices/{INV}", inv, T); check("edit draft", s == 200 and b["grand_total"] == "46750.00", (s, b.get("grand_total")))
s, b = call("POST", f"/invoices/{INV}/payments", {"amount": 10, "payment_date": time.strftime("%Y-%m-%d"), "method": "cash"}, T)
check("payment on draft -> 422", s == 422, (s, b))
s, b = call("POST", f"/invoices/{INV}/issue", token=T); check("issue assigns number", s == 200 and b["status"] == "issued" and b["invoice_number"].startswith("INV-20"), (s, b))
print("     number:", b.get("invoice_number"))
s, b = call("PUT", f"/invoices/{INV}", inv, T); check("edit issued -> 422", s == 422, (s, b))
s, b = call("DELETE", f"/invoices/{INV}", token=T); check("delete issued -> 422", s == 422, (s, b))
s, b = call("POST", f"/invoices/{INV}/payments", {"amount": 99999999, "payment_date": time.strftime("%Y-%m-%d"), "method": "cash"}, T)
check("overpayment -> 422", s == 422, (s, b))
s, b = call("POST", f"/invoices/{INV}/payments", {"amount": 20000, "payment_date": time.strftime("%Y-%m-%d"), "method": "raast", "reference": "RAAST-1"}, T)
check("partial payment", s == 201 and b["status"] == "partially_paid" and b["balance_due"] == "26750.00", (s, b.get("status"), b.get("balance_due")))
s, b = call("POST", f"/invoices/{INV}/void", {"reason": "Customer cancelled the order"}, T); check("void with payments -> 422", s == 422, (s, b))
s, b = call("POST", f"/invoices/{INV}/payments", {"amount": 26750, "payment_date": time.strftime("%Y-%m-%d"), "method": "bank_transfer"}, T)
check("full payment -> paid", s == 201 and b["status"] == "paid" and len(b["payments"]) == 2, (s, b.get("status")))

s, b = call("POST", "/invoices", {**inv, "issue": True}, T); check("create + issue in one step", s == 200 and b["status"] == "issued", (s, b))
INV2 = b["id"]
s, b = call("POST", f"/invoices/{INV2}/void", {"reason": "Duplicate invoice"}, T); check("void issued", s == 200 and b["status"] == "voided", (s, b))
s, b = call("POST", "/invoices", inv, T); DRAFT = b["id"]
s, b = call("DELETE", f"/invoices/{DRAFT}", token=T); check("delete draft", s == 200, (s, b))

s, b = call("GET", "/dashboard", token=T)
check("dashboard counts billed only", s == 200 and b["kpis"]["sales_this_month"] == 46750 and b["kpis"]["outstanding"] == 0, b["kpis"])
s, b = call("GET", "/reports/overview", token=T); check("report overview", s == 200 and b["summary"]["gross_sales"] == 46750 and b["summary"]["collected"] == 46750, b)
s, b = call("GET", "/reports/sales?period=yearly", token=T); check("report sales", s == 200 and len(b["data"]) >= 1, b)
s, b = call("GET", "/reports/tax", token=T); check("report tax by rate", s == 200 and len(b["data"]) == 2, b)
s, b = call("GET", "/reports/receivables", token=T); check("receivables", s == 200 and b["total"] == 0, b)
s, b = call("GET", "/invoices?status=paid", token=T); check("filter invoices", s == 200 and b["total"] == 1, b.get("total"))

# Cross-tenant isolation
reg2 = {**reg, "email": f"other{tag}@example.test", "business_name": "Other Co"}
s, b = call("POST", "/register", reg2); T2 = b["token"]
s, b = call("GET", f"/invoices/{INV}", token=T2); check("other tenant cannot read invoice -> 404", s == 404, (s, b))
s, b = call("GET", f"/customers/{CUST}", token=T2); check("other tenant cannot read customer -> 404", s == 404, (s, b))
s, b = call("POST", "/invoices", inv, T2); check("other tenant cannot invoice my customer -> 422", s == 422, (s, b))
s, b = call("GET", "/super-admin/overview", token=T2); check("business user blocked from super admin -> 403", s == 403, (s, b))

# Super admin
s, b = call("POST", "/login", {"email": ADMIN_EMAIL, "password": ADMIN_PW}); check("super admin login", s == 200 and b["user"]["role"] == "super_admin", (s, b)); TA = b["token"]
s, b = call("GET", "/super-admin/tenants", token=TA); check("list tenants", s == 200 and b["total"] >= 2, b.get("total"))
TEN2 = [t for t in b["data"] if t["legal_name"] == "Other Co"][0]["id"]
s, b = call("PATCH", f"/super-admin/tenants/{TEN2}", {"status": "suspended"}, TA); check("suspend tenant", s == 200 and b["status"] == "suspended", (s, b))
s, b = call("GET", "/dashboard", token=T2); check("suspended tenant token revoked -> 401", s == 401, (s, b))
s, b = call("POST", "/login", {"email": reg2["email"], "password": reg2["password"]}); check("suspended tenant cannot log in", s == 422, (s, b))
s, b = call("PATCH", f"/super-admin/tenants/{TEN2}", {"status": "active"}, TA); check("reactivate tenant", s == 200, (s, b))
s, b = call("GET", "/dashboard", token=TA); check("super admin has no business dashboard -> 403", s == 403, (s, b))

s, b = call("POST", "/logout", token=T); check("logout", s == 200, (s, b))
s, b = call("GET", "/me", token=T); check("token revoked after logout -> 401", s == 401, (s, b))

print(f"\n{'ALL PASSED' if fails == 0 else str(fails) + ' FAILED'}")
sys.exit(1 if fails else 0)
