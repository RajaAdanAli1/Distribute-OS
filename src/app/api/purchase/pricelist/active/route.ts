import { UserRole } from "@/lib/roles";
import { withAuth } from "@/lib/auth";
import { jsonFail, jsonOk } from "@/lib/api";
import { getActivePrice } from "@/lib/purchase/price";

export async function GET(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.WH_MGR, UserRole.FINANCE],
    async (auth) => {
      const { searchParams } = new URL(request.url);
      const skuId = searchParams.get("skuId");
      const principalId = searchParams.get("principalId");

      if (!skuId || !principalId) {
        return jsonFail("skuId and principalId are required");
      }

      const entry = await getActivePrice({
        tenantId: auth.tenantId,
        skuId,
        principalId,
      });

      if (!entry) {
        return jsonFail("No active price list entry found", 404);
      }

      return jsonOk(entry);
    }
  );
}
