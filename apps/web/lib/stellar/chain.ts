import { connect } from "@fair-guess/kit/network";

import { CONTRACT_ID, RPC_URL } from "@/lib/stellar/config";

/** Comes with the whole Stellar SDK, so only modules that load on demand import this one. */
export const chain = connect(CONTRACT_ID, RPC_URL);
