CREATE ROLE "meadow_rls";--> statement-breakpoint
GRANT "meadow_rls" TO CURRENT_USER;--> statement-breakpoint
GRANT USAGE ON SCHEMA "public" TO "meadow_rls";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "applications" TO "meadow_rls";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "environments" TO "meadow_rls";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "users" TO "meadow_rls";--> statement-breakpoint
ALTER TABLE "applications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "environments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "applications_tenant_isolation" ON "applications" AS PERMISSIVE FOR ALL TO "meadow_rls" USING ("applications"."tenant_id" = (current_setting('app.tenant_id', true))::uuid) WITH CHECK ("applications"."tenant_id" = (current_setting('app.tenant_id', true))::uuid);--> statement-breakpoint
CREATE POLICY "environments_tenant_isolation" ON "environments" AS PERMISSIVE FOR ALL TO "meadow_rls" USING ("environments"."tenant_id" = (current_setting('app.tenant_id', true))::uuid) WITH CHECK ("environments"."tenant_id" = (current_setting('app.tenant_id', true))::uuid);--> statement-breakpoint
CREATE POLICY "users_tenant_isolation" ON "users" AS PERMISSIVE FOR ALL TO "meadow_rls" USING ("users"."tenant_id" = (current_setting('app.tenant_id', true))::uuid) WITH CHECK ("users"."tenant_id" = (current_setting('app.tenant_id', true))::uuid);
