import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The lesson schedule moves from "one per group" to "one shared schedule per teacher, shown
 * across all their groups". Existing entries are backfilled from their group's teacher rather
 * than dropped, so nothing already on the current/next week's plan is lost.
 */
export class ScheduleTeacherWide1784555475341 implements MigrationInterface {
  name = 'ScheduleTeacherWide1784555475341';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "schedule_entries" ADD "teacherId" uuid`);
    await queryRunner.query(`
      UPDATE "schedule_entries" se
      SET "teacherId" = g."teacherId"
      FROM "groups" g
      WHERE se."groupId" = g."id"
    `);
    // An entry whose group no longer exists can't be backfilled - these are always stale
    // (past-week) rows anyway per the nightly purge, so drop them rather than leave teacherId null.
    await queryRunner.query(`DELETE FROM "schedule_entries" WHERE "teacherId" IS NULL`);
    await queryRunner.query(`ALTER TABLE "schedule_entries" ALTER COLUMN "teacherId" SET NOT NULL`);

    await queryRunner.query(`ALTER TABLE "schedule_entries" DROP CONSTRAINT "FK_5c5c9564d4134405a137d1f795b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_5c5c9564d4134405a137d1f795"`);
    await queryRunner.query(`ALTER TABLE "schedule_entries" DROP COLUMN "groupId"`);

    await queryRunner.query(`CREATE INDEX "IDX_af14c0e158e0e771e68379016a" ON "schedule_entries" ("teacherId")`);
    await queryRunner.query(
      `ALTER TABLE "schedule_entries" ADD CONSTRAINT "FK_af14c0e158e0e771e68379016a5" FOREIGN KEY ("teacherId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "schedule_entries" DROP CONSTRAINT "FK_af14c0e158e0e771e68379016a5"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_af14c0e158e0e771e68379016a"`);

    await queryRunner.query(`ALTER TABLE "schedule_entries" ADD "groupId" uuid`);
    // Entries were consolidated to teacher level going forward - there's no single group to
    // restore them to, so a rollback clears the (by-then-transient) current week's plan rather
    // than guess. This is a one-way simplification; down exists for dev rollback completeness.
    await queryRunner.query(`DELETE FROM "schedule_entries"`);
    await queryRunner.query(`ALTER TABLE "schedule_entries" ALTER COLUMN "groupId" SET NOT NULL`);
    await queryRunner.query(`CREATE INDEX "IDX_5c5c9564d4134405a137d1f795" ON "schedule_entries" ("groupId")`);
    await queryRunner.query(
      `ALTER TABLE "schedule_entries" ADD CONSTRAINT "FK_5c5c9564d4134405a137d1f795b" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`ALTER TABLE "schedule_entries" DROP COLUMN "teacherId"`);
  }
}
