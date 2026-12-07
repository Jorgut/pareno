"""Model smoke comparison only. Authored examples are not independent labels."""
import json
from lexical_v04d_semantic import rank
senses=[{"term":"bank","definitions":["A financial institution accepting deposits and lending money."]},{"term":"bank","definitions":["The sloping land along the side of a river."]}]
cases=[("en","I deposited my salary into my savings account.",0),("zh-Hans","我把工资存进了储蓄账户。",0),("ko","강가에서 산책을 했다.",1),("ar","جلسنا على ضفة النهر.",1)]
report=[]
for locale,context,expected in cases:
 result=rank("bank",context,senses)
 assert sorted(result["order"])==[0,1] and result["probability"] is None
 report.append({"locale":locale,"top":result["order"][0],"expected":expected,"smokeMatch":result["order"][0]==expected})
print(json.dumps({"scope":"authored development smoke only; not held-out WSD accuracy","results":report},ensure_ascii=False))
