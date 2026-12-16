import { Schema, model } from "mongoose";

interface IOAuthTransaction {
  _id: string;
  code_verifier: string;
  nonce: string;
  expires_at: Date;
}

const oauth_transaction_schema = new Schema<IOAuthTransaction>(
  {
    _id: {
      type: String,
      required: true,
    },
    code_verifier: {
      type: String,
      required: true,
    },
    nonce: {
      type: String,
      required: true,
    },
    expires_at: {
      type: Date,
      required: true,
    },
  },
  {
    versionKey: false,
  }
);

oauth_transaction_schema.index(
  { expires_at: 1 },
  { expireAfterSeconds: 0 }
);

export const OAuthTransaction = model<IOAuthTransaction>(
  "OAuthTransaction",
  oauth_transaction_schema
);
