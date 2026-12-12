import mongoose, { Schema, type Model } from "mongoose";

const rateLimitBucketSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    count: { type: Number, required: true, default: 0 },
    windowExpiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "rate_limit_buckets" }
);

rateLimitBucketSchema.index({ windowExpiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimitBucketDoc = mongoose.InferSchemaType<
  typeof rateLimitBucketSchema
>;

export const RateLimitBucketModel: Model<RateLimitBucketDoc> =
  (mongoose.models.RateLimitBucket as Model<RateLimitBucketDoc>) ||
  mongoose.model<RateLimitBucketDoc>(
    "RateLimitBucket",
    rateLimitBucketSchema
  );
