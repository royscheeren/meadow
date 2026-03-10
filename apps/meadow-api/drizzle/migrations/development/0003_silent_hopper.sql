CREATE TYPE "public"."entitlement_effect" AS ENUM('allow', 'deny');--> statement-breakpoint
CREATE TYPE "public"."entitlement_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."internal_service_name" AS ENUM('harbour', 'gatehouse', 'wallet');--> statement-breakpoint
CREATE TYPE "public"."service_api_key_status" AS ENUM('active', 'rotating', 'revoked');--> statement-breakpoint

CREATE TABLE "service_api_keys" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "service_name" "public"."internal_service_name" NOT NULL,
  "environment" text NOT NULL,
  "key_prefix" text NOT NULL,
  "secret_hash" text NOT NULL,
  "status" "public"."service_api_key_status" DEFAULT 'active' NOT NULL,
  "expires_at" timestamp,
  "last_used_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "rotated_at" timestamp,
  "metadata" jsonb,
  CONSTRAINT "service_api_keys_key_prefix_unique" UNIQUE("key_prefix")
);--> statement-breakpoint

CREATE TABLE "tenant_entitlements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" uuid NOT NULL,
  "service_name" "public"."internal_service_name" NOT NULL,
  "product_code" text NOT NULL,
  "action" text,
  "effect" "public"."entitlement_effect" DEFAULT 'allow' NOT NULL,
  "status" "public"."entitlement_status" DEFAULT 'active' NOT NULL,
  "starts_at" timestamp,
  "expires_at" timestamp,
  "metadata" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "modified_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint

ALTER TABLE "tenant_entitlements" ADD CONSTRAINT "tenant_entitlements_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_api_keys_service_name_idx" ON "service_api_keys" USING btree ("service_name");--> statement-breakpoint
CREATE INDEX "service_api_keys_status_idx" ON "service_api_keys" USING btree ("status");--> statement-breakpoint
CREATE INDEX "tenant_entitlements_tenant_id_idx" ON "tenant_entitlements" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "tenant_entitlements_service_name_idx" ON "tenant_entitlements" USING btree ("service_name");--> statement-breakpoint
