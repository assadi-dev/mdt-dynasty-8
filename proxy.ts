import { NextRequest, NextResponse } from "next/server";
import { accountValidationRedirect, authRedirect } from "./middlewares/redirect";
import { auth } from "./lib/auth";
import { headers } from "next/headers";
import { PRIVATE_ROUTES_MATCHERS } from "./core/routers/proxy";


export async function proxy(request: NextRequest) {


    const session = await auth.api.getSession({
        headers: await headers()
    })


    if (!session?.user) {
        return authRedirect(request);
    }

    //Is aprouved
    if (session) {

        return accountValidationRedirect(request, session);
    }

    return NextResponse.next()



}

export const config = {
    matcher: [

        "/reglement",
        "/dashboard",
        "/customisation",
        "/comptabilite",
        "/fournitures",
        "/database",
        "/fourriere",
        "/historique",
        "/admin",
        "/profile"

    ],
};
