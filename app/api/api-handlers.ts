import { NextResponse } from "next/server";
import {
    BadGateway,
    BadRequest,
    Conflict,
    Forbidden,
    GatewayTimeout,
    InternalError,
    LimitExceeded,
    NotFound,
    NotImplemented,
    RangeNotSatisfiable,
    ServiceUnavailable,
    Unauthorized,
    UnprocessableEntity,
    getHttpErrorReason,
} from "@/core/http/http-errors";
import { DefaultErrorStrategy } from "./strategy/default-error-strategy";
import { ErrorContextStrategy } from "./strategy/error-strategy";
import { InstanceErrorStrategy } from "./strategy/instance-error-strategy";

const API_VERSION = "v1"

export const BACKEND_API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/${API_VERSION}`;


const errorContext = new ErrorContextStrategy(
    [
        new InstanceErrorStrategy(BadRequest),
        new InstanceErrorStrategy(Unauthorized),
        new InstanceErrorStrategy(Forbidden),
        new InstanceErrorStrategy(NotFound),
        new InstanceErrorStrategy(Conflict),
        new InstanceErrorStrategy(UnprocessableEntity),
        new InstanceErrorStrategy(RangeNotSatisfiable),
        new InstanceErrorStrategy(LimitExceeded),
        new InstanceErrorStrategy(NotImplemented),
        new InstanceErrorStrategy(BadGateway),
        new InstanceErrorStrategy(ServiceUnavailable),
        new InstanceErrorStrategy(GatewayTimeout),
        new InstanceErrorStrategy(InternalError),
    ],
    new DefaultErrorStrategy(),
);




// Le corps d'une écriture (POST, PATCH, DELETE groupé) : un objet JSON. `T` est le DTO que le
// service attend ; sa forme n'est pas vérifiée ici, c'est le service qui la valide.
export const readJsonBody = async <T = Record<string, unknown>>(request: Request): Promise<T> => {
    const body: unknown = await request.json().catch(() => undefined);
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new BadRequest("Corps de requête invalide.");
    }
    return body as T;
}


// Le corps d'un envoi de fichier (`multipart/form-data`), en objet : un champ texte donne une chaîne, un
// champ fichier un `File`. `T` est le DTO que le service attend ; le service le valide.
export const readFormData = async <T = Record<string, FormDataEntryValue>>(request: Request): Promise<T> => {
    const form = await request.formData().catch(() => undefined);
    if (!form) {
        throw new BadRequest("Corps de requête invalide.");
    }
    return Object.fromEntries(form) as T;
}


// Les fichiers d'un envoi (`multipart/form-data`), dans l'ordre, quel que soit le nom de leur champ (`file`,
// `files[]`…) : `readFormData` ne garderait que le dernier d'un champ répété. Les champs texte (Uppy ajoute
// `name`, `type`…) sont ignorés. Sans fichier, la liste est vide : c'est le service qui le refuse.
export const readFormFiles = async (request: Request): Promise<File[]> => {
    const form = await request.formData().catch(() => undefined);
    if (!form) {
        throw new BadRequest("Corps de requête invalide.");
    }
    return [...form.values()].filter((value): value is File => value instanceof File);
}


// La query string d'une lecture, en objet. Ses valeurs sont du texte : le service les valide et
// les convertit (nombres, booléens). `T` est le DTO de liste que le service attend.
export const readSearchParams = <T = Record<string, string>>(request: Request): T =>
    Object.fromEntries(new URL(request.url).searchParams) as T;


export const handleApiError = async (error: unknown) => {
    const { message, code } = errorContext.handle(error);
    debugApiError(error);
    const reason = getHttpErrorReason(error);
    return NextResponse.json(reason ? { message, reason } : { message }, { status: code });
}


export const debugApiError = (error: unknown) => {
    if (error instanceof Error) {
        console.error(" #################### DEBUG API ERROR #################### ")
        console.error(error);
    }

}

// Le proxy relaie la query string telle quelle (pagination, tri, recherche, filtres) : c'est l'API qui la valide.
export const withSearchParams = (path: string, searchParams?: URLSearchParams) => {
    const query = searchParams?.toString();
    return query ? `${path}?${query}` : path;
}

