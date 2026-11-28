import type { Lang } from "../types";
import type { StringTable } from "./table";
import hi from "./hi"; import bn from "./bn"; import mr from "./mr"; import te from "./te"; import ta from "./ta";
import gu from "./gu"; import ur from "./ur"; import kn from "./kn"; import or from "./or"; import ml from "./ml";
import pa from "./pa"; import as from "./as"; import mai from "./mai"; import sat from "./sat"; import ks from "./ks";
import ne from "./ne"; import sd from "./sd"; import doi from "./doi"; import kok from "./kok"; import mni from "./mni";
import brx from "./brx"; import sa from "./sa"; import en from "./en";

export type { StringTable };
export const TABLES: Record<Lang, StringTable> = { hi, bn, mr, te, ta, gu, ur, kn, or, ml, pa, as, mai, sat, ks, ne, sd, doi, kok, mni, brx, sa, en };
