GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "global_identifiers" TO "meadow_rls";--> statement-breakpoint
ALTER TABLE "global_identifiers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "global_identifiers_tenant_isolation" ON "global_identifiers" AS PERMISSIVE FOR ALL TO "meadow_rls" USING ("global_identifiers"."tenant_id" = (current_setting('app.tenant_id', true))::uuid) WITH CHECK ("global_identifiers"."tenant_id" = (current_setting('app.tenant_id', true))::uuid);
