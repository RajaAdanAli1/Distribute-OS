import { UserRole } from "@/lib/roles";
import { withAuth } from "@/lib/auth";
import { jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  return withAuth(
    request,
    [UserRole.PURCHASE_MGR, UserRole.FINANCE, UserRole.WH_MGR],
    async (auth) => {
      const { searchParams } = new URL(request.url);
      const search = searchParams.get("search") ?? "";

      const principals = await prisma.principal.findMany({
        where: {
          tenantId: auth.tenantId,
          isDeleted: false,
          ...(search
            ? { name: { contains: search, mode: "insensitive" as const } }
            : {}),
        },
        orderBy: { name: "asc" },
      });

      return jsonOk(principals);
    }
  );
}
