import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgView,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const activities = pgTable(
  "activities",
  {
    id: uuid().primaryKey().notNull(),
    playerId: uuid("player_id").notNull(),
    statusId: smallint("status_id").notNull(),
    startedAt: timestamp("started_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_activities_player_status").using(
      "btree",
      table.playerId.asc().nullsLast().op("int2_ops"),
      table.statusId.asc().nullsLast().op("int2_ops"),
    ),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_activities_player",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.statusId],
      foreignColumns: [gameStatuses.id],
      name: "fk_activities_status",
    }).onDelete("restrict"),
    check(
      "chk_activity_completed_after_start",
      sql`(completed_at IS NULL) OR (completed_at >= started_at)`,
    ),
  ],
);

export const activityConfigurations = pgTable(
  "activity_configurations",
  {
    id: uuid().primaryKey().notNull(),
    activityId: uuid("activity_id").notNull(),
    configuration: jsonb().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.activityId],
      foreignColumns: [activities.id],
      name: "fk_activity_configurations_activity",
    }).onDelete("cascade"),
    unique("uq_activity_configurations_activity").on(table.activityId),
  ],
);

export const captureModes = pgTable(
  "capture_modes",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_capture_modes_implementation_key").on(table.implementationKey),
  ],
);

export const checkoutAnswers = pgTable(
  "checkout_answers",
  {
    id: uuid().primaryKey().notNull(),
    playerId: uuid("player_id").notNull(),
    targetNumber: smallint("target_number").notNull(),
    answer: text().notNull(),
    responseMs: integer("response_ms").notNull(),
    answeredAt: timestamp("answered_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_checkout_answers_player",
    }).onDelete("cascade"),
    unique("uq_checkout_answers_player_answered_at").on(
      table.playerId,
      table.answeredAt,
    ),
    check(
      "chk_checkout_answers_target_number",
      sql`(target_number >= 41) AND (target_number <= 170)`,
    ),
    check(
      "chk_checkout_answers_answer_length",
      sql`(length(answer) >= 1) AND (length(answer) <= 20)`,
    ),
    check(
      "chk_checkout_answers_response_ms",
      sql`(response_ms >= 0) AND (response_ms <= 600000)`,
    ),
  ],
);

export const configurationTemplates = pgTable(
  "configuration_templates",
  {
    id: uuid().primaryKey().notNull(),
    gameTypeId: uuid("game_type_id").notNull(),
    playerId: uuid("player_id"),
    name: text().notNull(),
    description: text(),
    configuration: jsonb().notNull(),
    isSystemTemplate: boolean("is_system_template").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_configuration_templates_game_type").using(
      "btree",
      table.gameTypeId.asc().nullsLast().op("uuid_ops"),
    ),
    index("idx_configuration_templates_player")
      .using("btree", table.playerId.asc().nullsLast().op("uuid_ops"))
      .where(sql`(player_id IS NOT NULL)`),
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_configuration_templates_game_type",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_configuration_templates_player",
    }).onDelete("cascade"),
    check(
      "chk_configuration_templates_system_ownership",
      sql`(NOT is_system_template) OR (player_id IS NULL)`,
    ),
    check(
      "chk_configuration_templates_name_not_empty",
      sql`length(TRIM(BOTH FROM name)) > 0`,
    ),
    check(
      "chk_configuration_templates_object",
      sql`jsonb_typeof(configuration) = 'object'::text`,
    ),
  ],
);

export const dartDeclarations = pgTable(
  "dart_declarations",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_dart_declarations_implementation_key").on(
      table.implementationKey,
    ),
  ],
);

export const dartPicks = pgTable(
  "dart_picks",
  {
    id: uuid().primaryKey().notNull(),
    dartId: uuid("dart_id").notNull(),
    pickNumber: smallint("pick_number").notNull(),
    targetNumber: smallint("target_number").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.dartId],
      foreignColumns: [darts.id],
      name: "fk_dart_picks_dart",
    }).onDelete("cascade"),
    unique("uq_dart_picks_dart_pick").on(table.dartId, table.pickNumber),
    check(
      "chk_dart_pick_number",
      sql`(pick_number >= 1) AND (pick_number <= 2)`,
    ),
    check(
      "chk_dart_pick_target",
      sql`(target_number >= 1) AND (target_number <= 20)`,
    ),
  ],
);

export const dartZones = pgTable(
  "dart_zones",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_dart_zones_implementation_key").on(table.implementationKey),
  ],
);

export const darts = pgTable(
  "darts",
  {
    id: uuid().primaryKey().notNull(),
    turnId: uuid("turn_id").notNull(),
    dartNumber: smallint("dart_number").notNull(),
    intendedTargetNumber: smallint("intended_target_number"),
    intendedZoneId: smallint("intended_zone_id"),
    hitTargetNumber: smallint("hit_target_number"),
    hitZoneId: smallint("hit_zone_id"),
    score: integer().default(0).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    locationX: numeric("location_x", { precision: 6, scale: 2 }),
    locationY: numeric("location_y", { precision: 6, scale: 2 }),
    declaredResultId: smallint("declared_result_id"),
  },
  (table) => [
    index("idx_darts_hit_target").using(
      "btree",
      table.hitTargetNumber.asc().nullsLast().op("int2_ops"),
      table.hitZoneId.asc().nullsLast().op("int2_ops"),
    ),
    index("idx_darts_intended_target").using(
      "btree",
      table.intendedTargetNumber.asc().nullsLast().op("int2_ops"),
      table.intendedZoneId.asc().nullsLast().op("int2_ops"),
    ),
    index("idx_darts_zone_accuracy").using(
      "btree",
      table.intendedZoneId.asc().nullsLast().op("int2_ops"),
      table.hitZoneId.asc().nullsLast().op("int2_ops"),
    ),
    foreignKey({
      columns: [table.turnId],
      foreignColumns: [turns.id],
      name: "fk_darts_turn",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.intendedZoneId],
      foreignColumns: [dartZones.id],
      name: "fk_darts_intended_zone",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.hitZoneId],
      foreignColumns: [dartZones.id],
      name: "fk_darts_hit_zone",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.declaredResultId],
      foreignColumns: [dartDeclarations.id],
      name: "fk_darts_declared_result",
    }).onDelete("restrict"),
    unique("uq_darts_turn_number").on(table.turnId, table.dartNumber),
    check("chk_dart_number", sql`dart_number > 0`),
    check(
      "chk_intended_target",
      sql`(intended_target_number IS NULL) OR ((intended_target_number >= 1) AND (intended_target_number <= 25))`,
    ),
    check(
      "chk_hit_target",
      sql`(hit_target_number IS NULL) OR ((hit_target_number >= 1) AND (hit_target_number <= 25))`,
    ),
    check("chk_dart_number_positive", sql`dart_number > 0`),
    check("chk_dart_score_positive", sql`score >= 0`),
    check(
      "chk_hit_consistency",
      sql`((hit_zone_id IS NULL) AND (hit_target_number IS NULL)) OR (hit_zone_id IS NOT NULL)`,
    ),
    check(
      "chk_dart_location_pair",
      sql`((location_x IS NULL) AND (location_y IS NULL)) OR ((location_x IS NOT NULL) AND (location_y IS NOT NULL))`,
    ),
  ],
);

export const durationTypes = pgTable(
  "duration_types",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_duration_types_implementation_key").on(table.implementationKey),
  ],
);

export const exerciseConfigurations = pgTable(
  "exercise_configurations",
  {
    id: uuid().primaryKey().notNull(),
    exerciseSessionId: uuid("exercise_session_id").notNull(),
    configuration: jsonb().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_configuration_session").using(
      "btree",
      table.exerciseSessionId.asc().nullsLast().op("uuid_ops"),
    ),
    foreignKey({
      columns: [table.exerciseSessionId],
      foreignColumns: [exerciseSessions.id],
      name: "fk_exercise_configurations_exercise_session",
    }).onDelete("cascade"),
    unique("uq_exercise_configurations_exercise_session").on(
      table.exerciseSessionId,
    ),
    check(
      "chk_configuration_not_empty",
      sql`jsonb_typeof(configuration) = 'object'::text`,
    ),
  ],
);

export const exerciseRulesetVersions = pgTable(
  "exercise_ruleset_versions",
  {
    id: uuid().primaryKey().notNull(),
    exerciseTypeId: uuid("exercise_type_id").notNull(),
    implementationKey: text("implementation_key").notNull(),
    versionNumber: integer("version_number").notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.exerciseTypeId],
      foreignColumns: [exerciseTypes.id],
      name: "fk_exercise_ruleset_versions_type",
    }).onDelete("restrict"),
    unique("uq_exercise_ruleset_versions_type_id").on(
      table.id,
      table.exerciseTypeId,
    ),
    unique("uq_exercise_ruleset_versions_implementation_key").on(
      table.implementationKey,
    ),
  ],
);

export const exerciseSessions = pgTable(
  "exercise_sessions",
  {
    id: uuid().primaryKey().notNull(),
    activityId: uuid("activity_id").notNull(),
    playerId: uuid("player_id").notNull(),
    gameTypeId: uuid("game_type_id"),
    captureModeId: smallint("capture_mode_id"),
    inputModeId: smallint("input_mode_id"),
    statusId: smallint("status_id").notNull(),
    rulesetVersionId: uuid("ruleset_version_id"),
    startedAt: timestamp("started_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    exerciseTypeId: uuid("exercise_type_id").notNull(),
    exerciseRulesetVersionId: uuid("exercise_ruleset_version_id"),
    routineStepSequenceNumber: integer("routine_step_sequence_number"),
  },
  (table) => [
    index("idx_exercise_sessions_player_game_completed").using(
      "btree",
      table.playerId.asc().nullsLast().op("timestamptz_ops"),
      table.gameTypeId.asc().nullsLast().op("uuid_ops"),
      table.completedAt.desc().nullsFirst().op("uuid_ops"),
    ),
    index("idx_sessions_active")
      .using(
        "btree",
        table.playerId.asc().nullsLast().op("int2_ops"),
        table.statusId.asc().nullsLast().op("int2_ops"),
      )
      .where(sql`(completed_at IS NULL)`),
    index("idx_sessions_activity").using(
      "btree",
      table.activityId.asc().nullsLast().op("uuid_ops"),
    ),
    index("idx_sessions_player_completed")
      .using(
        "btree",
        table.playerId.asc().nullsLast().op("timestamptz_ops"),
        table.completedAt.desc().nullsFirst().op("timestamptz_ops"),
      )
      .where(sql`(completed_at IS NOT NULL)`),
    index("idx_sessions_player_created").using(
      "btree",
      table.playerId.asc().nullsLast().op("timestamptz_ops"),
      table.createdAt.desc().nullsFirst().op("uuid_ops"),
    ),
    uniqueIndex("uq_sessions_single_active")
      .using(
        "btree",
        sql`player_id`,
        sql`COALESCE(game_type_id, exercise_type_id)`,
      )
      .where(sql`(completed_at IS NULL)`),
    foreignKey({
      columns: [table.activityId],
      foreignColumns: [activities.id],
      name: "fk_sessions_activity",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_sessions_player",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_sessions_game_type",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.captureModeId],
      foreignColumns: [captureModes.id],
      name: "fk_sessions_capture_mode",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.inputModeId],
      foreignColumns: [inputModes.id],
      name: "fk_sessions_input_mode",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.statusId],
      foreignColumns: [gameStatuses.id],
      name: "fk_sessions_status",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.rulesetVersionId],
      foreignColumns: [rulesetVersions.id],
      name: "fk_sessions_ruleset",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.captureModeId, table.inputModeId, table.rulesetVersionId],
      foreignColumns: [
        rulesetVersionCapabilities.rulesetVersionId,
        rulesetVersionCapabilities.captureModeId,
        rulesetVersionCapabilities.inputModeId,
      ],
      name: "fk_sessions_capability",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.exerciseTypeId],
      foreignColumns: [exerciseTypes.id],
      name: "fk_exercise_sessions_exercise_type",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.exerciseRulesetVersionId],
      foreignColumns: [exerciseRulesetVersions.id],
      name: "fk_exercise_sessions_exercise_ruleset_version",
    }).onDelete("restrict"),
    check(
      "chk_session_completed_after_start",
      sql`(completed_at IS NULL) OR (completed_at >= started_at)`,
    ),
    check(
      "chk_exercise_sessions_game_pair",
      sql`(game_type_id IS NULL) = (ruleset_version_id IS NULL)`,
    ),
    check(
      "chk_exercise_sessions_capture_pair",
      sql`(capture_mode_id IS NULL) = (input_mode_id IS NULL)`,
    ),
  ],
);

export const exerciseStages = pgTable(
  "exercise_stages",
  {
    id: uuid().primaryKey().notNull(),
    exerciseSessionId: uuid("exercise_session_id").notNull(),
    parentStageId: uuid("parent_stage_id"),
    stageTypeId: smallint("stage_type_id").notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_stages_parent").using(
      "btree",
      table.parentStageId.asc().nullsLast().op("uuid_ops"),
    ),
    index("idx_stages_session_sequence").using(
      "btree",
      table.exerciseSessionId.asc().nullsLast().op("int4_ops"),
      table.sequenceNumber.asc().nullsLast().op("int4_ops"),
    ),
    uniqueIndex("uq_stages_root_sequence")
      .using(
        "btree",
        table.exerciseSessionId.asc().nullsLast().op("uuid_ops"),
        table.sequenceNumber.asc().nullsLast().op("uuid_ops"),
      )
      .where(sql`(parent_stage_id IS NULL)`),
    uniqueIndex("uq_stages_sibling_sequence")
      .using(
        "btree",
        table.exerciseSessionId.asc().nullsLast().op("int4_ops"),
        table.parentStageId.asc().nullsLast().op("uuid_ops"),
        table.sequenceNumber.asc().nullsLast().op("uuid_ops"),
      )
      .where(sql`(parent_stage_id IS NOT NULL)`),
    foreignKey({
      columns: [table.exerciseSessionId],
      foreignColumns: [exerciseSessions.id],
      name: "fk_stage_session",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.parentStageId],
      foreignColumns: [table.id],
      name: "fk_stage_parent",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.stageTypeId],
      foreignColumns: [stageTypes.id],
      name: "fk_stage_type",
    }).onDelete("restrict"),
    check("chk_stage_sequence_positive", sql`sequence_number > 0`),
    check(
      "chk_stage_not_self_parent",
      sql`(parent_stage_id IS NULL) OR (parent_stage_id <> id)`,
    ),
  ],
);

export const exerciseTemplates = pgTable(
  "exercise_templates",
  {
    id: uuid().primaryKey().notNull(),
    gameTypeId: uuid("game_type_id"),
    name: text().notNull(),
    description: text(),
    isSystemTemplate: boolean("is_system_template").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    exerciseTypeId: uuid("exercise_type_id").notNull(),
    defaultConfiguration: jsonb("default_configuration"),
    exerciseRulesetVersionId: uuid("exercise_ruleset_version_id"),
    gameRulesetVersionId: uuid("game_ruleset_version_id"),
    difficultyTagId: smallint("difficulty_tag_id"),
    difficultyTagAxisId: smallint("difficulty_tag_axis_id")
      .generatedAlwaysAs(sql`
CASE
    WHEN (difficulty_tag_id IS NULL) THEN NULL::smallint
    ELSE (4)::smallint
END`),
  },
  (table) => [
    index("idx_exercise_templates_game_type").using(
      "btree",
      table.gameTypeId.asc().nullsLast().op("uuid_ops"),
    ),
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_exercise_templates_game_type",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.exerciseTypeId],
      foreignColumns: [exerciseTypes.id],
      name: "fk_exercise_templates_exercise_type",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.exerciseTypeId, table.exerciseRulesetVersionId],
      foreignColumns: [
        exerciseRulesetVersions.id,
        exerciseRulesetVersions.exerciseTypeId,
      ],
      name: "fk_exercise_templates_ruleset_version",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.gameTypeId, table.gameRulesetVersionId],
      foreignColumns: [rulesetVersions.id, rulesetVersions.gameTypeId],
      name: "fk_exercise_templates_game_ruleset_version",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.difficultyTagId, table.difficultyTagAxisId],
      foreignColumns: [tags.id, tags.tagAxisId],
      name: "fk_exercise_templates_difficulty_tag",
    }).onDelete("restrict"),
    check(
      "chk_exercise_templates_game_ruleset_pair",
      sql`(game_ruleset_version_id IS NULL) OR (game_type_id IS NOT NULL)`,
    ),
  ],
);

export const exerciseTypeTags = pgTable(
  "exercise_type_tags",
  {
    exerciseTypeId: uuid("exercise_type_id").notNull(),
    tagId: smallint("tag_id").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_exercise_type_tags_primary")
      .using("btree", table.exerciseTypeId.asc().nullsLast().op("uuid_ops"))
      .where(sql`is_primary`),
    foreignKey({
      columns: [table.exerciseTypeId],
      foreignColumns: [exerciseTypes.id],
      name: "fk_exercise_type_tags_exercise_type",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.tagId],
      foreignColumns: [tags.id],
      name: "fk_exercise_type_tags_tag",
    }).onDelete("restrict"),
    primaryKey({
      columns: [table.exerciseTypeId, table.tagId],
      name: "exercise_type_tags_pkey",
    }),
  ],
);

export const exerciseTypes = pgTable(
  "exercise_types",
  {
    id: uuid().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    isPublished: boolean("is_published").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_exercise_types_implementation_key").on(table.implementationKey),
  ],
);

export const gameFeatures = pgTable(
  "game_features",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_game_features_implementation_key").on(table.implementationKey),
    check(
      "chk_game_features_key_not_empty",
      sql`length(TRIM(BOTH FROM implementation_key)) > 0`,
    ),
  ],
);

export const gameStatuses = pgTable(
  "game_statuses",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_game_statuses_implementation_key").on(table.implementationKey),
  ],
);

export const gameTypeFeatures = pgTable(
  "game_type_features",
  {
    gameTypeId: uuid("game_type_id").notNull(),
    gameFeatureId: smallint("game_feature_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_game_type_features_game_type").using(
      "btree",
      table.gameTypeId.asc().nullsLast().op("uuid_ops"),
    ),
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_game_type_features_game_type",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.gameFeatureId],
      foreignColumns: [gameFeatures.id],
      name: "fk_game_type_features_feature",
    }).onDelete("cascade"),
    primaryKey({
      columns: [table.gameTypeId, table.gameFeatureId],
      name: "game_type_features_pkey",
    }),
    unique("uq_game_type_feature").on(table.gameTypeId, table.gameFeatureId),
  ],
);

export const gameTypeTags = pgTable(
  "game_type_tags",
  {
    gameTypeId: uuid("game_type_id").notNull(),
    tagContextId: smallint("tag_context_id").notNull(),
    tagId: smallint("tag_id").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_game_type_tags_primary")
      .using(
        "btree",
        table.gameTypeId.asc().nullsLast().op("int2_ops"),
        table.tagContextId.asc().nullsLast().op("int2_ops"),
      )
      .where(sql`is_primary`),
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_game_type_tags_game_type",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.tagContextId],
      foreignColumns: [tagContexts.id],
      name: "fk_game_type_tags_tag_context",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.tagId],
      foreignColumns: [tags.id],
      name: "fk_game_type_tags_tag",
    }).onDelete("restrict"),
    primaryKey({
      columns: [table.gameTypeId, table.tagContextId, table.tagId],
      name: "game_type_tags_pkey",
    }),
  ],
);

export const gameTypes = pgTable(
  "game_types",
  {
    id: uuid().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    isPublished: boolean("is_published").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_game_types_published")
      .using("btree", table.isPublished.asc().nullsLast().op("bool_ops"))
      .where(sql`(is_published = true)`),
    unique("uq_game_types_implementation_key").on(table.implementationKey),
    check(
      "chk_game_types_implementation_key_not_empty",
      sql`length(TRIM(BOTH FROM implementation_key)) > 0`,
    ),
    check(
      "chk_game_types_name_not_empty",
      sql`length(TRIM(BOTH FROM name)) > 0`,
    ),
  ],
);

export const inputModes = pgTable(
  "input_modes",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_input_modes_implementation_key").on(table.implementationKey),
  ],
);

export const participantTypes = pgTable(
  "participant_types",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_participant_types_implementation_key").on(
      table.implementationKey,
    ),
  ],
);

export const participants = pgTable(
  "participants",
  {
    id: uuid().primaryKey().notNull(),
    exerciseSessionId: uuid("exercise_session_id").notNull(),
    participantTypeId: smallint("participant_type_id").notNull(),
    playerId: uuid("player_id"),
    displayName: text("display_name").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_participants_session").using(
      "btree",
      table.exerciseSessionId.asc().nullsLast().op("uuid_ops"),
    ),
    foreignKey({
      columns: [table.exerciseSessionId],
      foreignColumns: [exerciseSessions.id],
      name: "fk_participants_session",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_participants_player",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.participantTypeId],
      foreignColumns: [participantTypes.id],
      name: "fk_participants_type",
    }).onDelete("restrict"),
    check(
      "chk_participants_dartbot_display_name",
      sql`(participant_type_id <> 3) OR (display_name = 'DartBot'::text)`,
    ),
    check(
      "chk_participants_player_type_has_player_id",
      sql`(participant_type_id <> 1) OR (player_id IS NOT NULL)`,
    ),
    check(
      "chk_participants_non_player_type_has_null_player_id",
      sql`(participant_type_id = 1) OR (player_id IS NULL)`,
    ),
    check(
      "chk_participant_identity",
      sql`(player_id IS NOT NULL) OR (display_name IS NOT NULL)`,
    ),
  ],
);

export const playerSettings = pgTable(
  "player_settings",
  {
    playerId: uuid("player_id").primaryKey().notNull(),
    defaultCaptureModeId: smallint("default_capture_mode_id"),
    defaultInputModeId: smallint("default_input_mode_id"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_player_settings_player",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.defaultCaptureModeId],
      foreignColumns: [captureModes.id],
      name: "fk_player_settings_capture_mode",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.defaultInputModeId],
      foreignColumns: [inputModes.id],
      name: "fk_player_settings_input_mode",
    }).onDelete("restrict"),
  ],
);

export const players = pgTable(
  "players",
  {
    id: uuid().primaryKey().notNull(),
    authUserId: text("auth_user_id").notNull(),
    displayName: text("display_name").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    dartsDescription: text("darts_description"),
    dartsWeightGrams: smallint("darts_weight_grams"),
  },
  (table) => [
    unique("uq_players_auth_user_id").on(table.authUserId),
    check(
      "chk_players_display_name_not_empty",
      sql`length(TRIM(BOTH FROM display_name)) > 0`,
    ),
    check(
      "chk_players_darts_description_not_empty",
      sql`(darts_description IS NULL) OR (length(TRIM(BOTH FROM darts_description)) > 0)`,
    ),
    check(
      "chk_players_darts_weight_grams_range",
      sql`(darts_weight_grams IS NULL) OR ((darts_weight_grams > 0) AND (darts_weight_grams <= 100))`,
    ),
  ],
);

export const routineSteps = pgTable(
  "routine_steps",
  {
    id: uuid().primaryKey().notNull(),
    routineTemplateId: uuid("routine_template_id").notNull(),
    exerciseTemplateId: uuid("exercise_template_id").notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    durationTypeId: smallint("duration_type_id").notNull(),
    durationValue: integer("duration_value").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    configuration: jsonb(),
  },
  (table) => [
    foreignKey({
      columns: [table.routineTemplateId],
      foreignColumns: [routineTemplates.id],
      name: "fk_routine_steps_routine",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.exerciseTemplateId],
      foreignColumns: [exerciseTemplates.id],
      name: "fk_routine_steps_exercise",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.durationTypeId],
      foreignColumns: [durationTypes.id],
      name: "fk_routine_steps_duration_type",
    }).onDelete("restrict"),
    unique("uq_routine_steps_sequence").on(
      table.routineTemplateId,
      table.sequenceNumber,
    ),
    check("chk_routine_step_sequence_positive", sql`sequence_number > 0`),
    check("chk_routine_duration_positive", sql`duration_value > 0`),
  ],
);

export const routineTemplates = pgTable(
  "routine_templates",
  {
    id: uuid().primaryKey().notNull(),
    playerId: uuid("player_id"),
    name: text().notNull(),
    description: text(),
    isSystemTemplate: boolean("is_system_template").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_routine_templates_player",
    }).onDelete("cascade"),
    check(
      "chk_routine_templates_player_ownership",
      sql`(is_system_template AND (player_id IS NULL)) OR ((NOT is_system_template) AND (player_id IS NOT NULL))`,
    ),
  ],
);

export const rulesetVersionCapabilities = pgTable(
  "ruleset_version_capabilities",
  {
    rulesetVersionId: uuid("ruleset_version_id").notNull(),
    captureModeId: smallint("capture_mode_id").notNull(),
    inputModeId: smallint("input_mode_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.rulesetVersionId],
      foreignColumns: [rulesetVersions.id],
      name: "fk_rvc_ruleset_version",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.captureModeId],
      foreignColumns: [captureModes.id],
      name: "fk_rvc_capture_mode",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.inputModeId],
      foreignColumns: [inputModes.id],
      name: "fk_rvc_input_mode",
    }).onDelete("restrict"),
    primaryKey({
      columns: [table.rulesetVersionId, table.captureModeId, table.inputModeId],
      name: "pk_ruleset_version_capabilities",
    }),
  ],
);

export const rulesetVersionTags = pgTable(
  "ruleset_version_tags",
  {
    rulesetVersionId: uuid("ruleset_version_id").notNull(),
    tagId: smallint("tag_id").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_ruleset_version_tags_primary")
      .using("btree", table.rulesetVersionId.asc().nullsLast().op("uuid_ops"))
      .where(sql`is_primary`),
    foreignKey({
      columns: [table.rulesetVersionId],
      foreignColumns: [rulesetVersions.id],
      name: "fk_ruleset_version_tags_ruleset_version",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.tagId],
      foreignColumns: [tags.id],
      name: "fk_ruleset_version_tags_tag",
    }).onDelete("restrict"),
    primaryKey({
      columns: [table.rulesetVersionId, table.tagId],
      name: "ruleset_version_tags_pkey",
    }),
  ],
);

export const rulesetVersions = pgTable(
  "ruleset_versions",
  {
    id: uuid().primaryKey().notNull(),
    gameTypeId: uuid("game_type_id").notNull(),
    implementationKey: text("implementation_key").notNull(),
    versionNumber: integer("version_number").notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.gameTypeId],
      foreignColumns: [gameTypes.id],
      name: "fk_ruleset_versions_game_type",
    }).onDelete("restrict"),
    unique("uq_ruleset_versions_game_type_id").on(table.id, table.gameTypeId),
    unique("uq_ruleset_versions_key").on(
      table.gameTypeId,
      table.implementationKey,
    ),
    unique("uq_ruleset_versions_number").on(
      table.gameTypeId,
      table.versionNumber,
    ),
    check("chk_ruleset_version_positive", sql`version_number > 0`),
  ],
);

export const schemaMigrations = pgTable("schema_migrations", {
  version: varchar().primaryKey().notNull(),
});

export const sessionWriteIdempotency = pgTable(
  "session_write_idempotency",
  {
    id: uuid().primaryKey().notNull(),
    sessionId: uuid("session_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    normalizedPayloadHash: text("normalized_payload_hash").notNull(),
    result: jsonb().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.sessionId],
      foreignColumns: [exerciseSessions.id],
      name: "fk_session_write_idempotency_session",
    }).onDelete("cascade"),
    unique("uq_session_write_idempotency_session_key").on(
      table.sessionId,
      table.idempotencyKey,
    ),
    check(
      "chk_session_write_idempotency_result_is_object",
      sql`jsonb_typeof(result) = 'object'::text`,
    ),
  ],
);

export const stageTypes = pgTable(
  "stage_types",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    description: text(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_stage_types_implementation_key").on(table.implementationKey),
  ],
);

export const tagAxes = pgTable(
  "tag_axes",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_tag_axes_implementation_key").on(table.implementationKey),
  ],
);

export const tagContexts = pgTable(
  "tag_contexts",
  {
    id: smallint().primaryKey().notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    unique("uq_tag_contexts_implementation_key").on(table.implementationKey),
  ],
);

export const tags = pgTable(
  "tags",
  {
    id: smallint().primaryKey().notNull(),
    tagAxisId: smallint("tag_axis_id").notNull(),
    implementationKey: text("implementation_key").notNull(),
    name: text().notNull(),
    sortOrder: smallint("sort_order").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.tagAxisId],
      foreignColumns: [tagAxes.id],
      name: "fk_tags_tag_axis",
    }).onDelete("restrict"),
    unique("uq_tags_id_axis").on(table.id, table.tagAxisId),
    unique("uq_tags_axis_implementation_key").on(
      table.tagAxisId,
      table.implementationKey,
    ),
    unique("uq_tags_axis_sort_order").on(table.tagAxisId, table.sortOrder),
  ],
);

export const trainingScheduleDays = pgTable(
  "training_schedule_days",
  {
    id: uuid().primaryKey().notNull(),
    trainingScheduleId: uuid("training_schedule_id").notNull(),
    dayOfWeek: smallint("day_of_week").notNull(),
    routineTemplateId: uuid("routine_template_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    index("idx_training_schedule_days_routine_template").using(
      "btree",
      table.routineTemplateId.asc().nullsLast().op("uuid_ops"),
    ),
    foreignKey({
      columns: [table.trainingScheduleId],
      foreignColumns: [trainingSchedules.id],
      name: "fk_training_schedule_days_training_schedule",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.routineTemplateId],
      foreignColumns: [routineTemplates.id],
      name: "fk_training_schedule_days_routine_template",
    }).onDelete("restrict"),
    unique("uq_training_schedule_days_training_schedule_day_of_week").on(
      table.trainingScheduleId,
      table.dayOfWeek,
    ),
    check(
      "chk_training_schedule_days_day_of_week",
      sql`(day_of_week >= 1) AND (day_of_week <= 7)`,
    ),
  ],
);

export const trainingSchedules = pgTable(
  "training_schedules",
  {
    id: uuid().primaryKey().notNull(),
    playerId: uuid("player_id").notNull(),
    name: text().notNull(),
    isActive: boolean("is_active").default(false).notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_training_schedules_player_active")
      .using("btree", table.playerId.asc().nullsLast().op("uuid_ops"))
      .where(sql`is_active`),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: "fk_training_schedules_player",
    }).onDelete("cascade"),
    check(
      "chk_training_schedules_name_not_empty",
      sql`length(TRIM(BOTH FROM name)) > 0`,
    ),
  ],
);

export const turns = pgTable(
  "turns",
  {
    id: uuid().primaryKey().notNull(),
    exerciseStageId: uuid("exercise_stage_id").notNull(),
    participantId: uuid("participant_id").notNull(),
    sequenceNumber: integer("sequence_number").notNull(),
    totalScore: integer("total_score").default(0).notNull(),
    completedAt: timestamp("completed_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    kept: boolean().default(false).notNull(),
  },
  (table) => [
    index("idx_turns_participant").using(
      "btree",
      table.participantId.asc().nullsLast().op("uuid_ops"),
    ),
    index("idx_turns_stage_sequence").using(
      "btree",
      table.exerciseStageId.asc().nullsLast().op("int4_ops"),
      table.sequenceNumber.asc().nullsLast().op("int4_ops"),
    ),
    foreignKey({
      columns: [table.exerciseStageId],
      foreignColumns: [exerciseStages.id],
      name: "fk_turn_stage",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.participantId],
      foreignColumns: [participants.id],
      name: "fk_turn_participant",
    }).onDelete("restrict"),
    unique("uq_turns_stage_participant_sequence").on(
      table.exerciseStageId,
      table.participantId,
      table.sequenceNumber,
    ),
    check("chk_turn_sequence_positive", sql`sequence_number > 0`),
  ],
);

export const vActiveSessions = pgView("v_active_sessions", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  gameTypeName: text("game_type_name"),
  captureModeKey: text("capture_mode_key"),
  inputModeKey: text("input_mode_key"),
  rulesetVersionKey: text("ruleset_version_key"),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
  isRoutineStep: boolean("is_routine_step"),
  configuration: jsonb(),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, gt.name AS game_type_name, cm.implementation_key AS capture_mode_key, im.implementation_key AS input_mode_key, rv.implementation_key AS ruleset_version_key, es.started_at, es.routine_step_sequence_number IS NOT NULL AS is_routine_step, ec.configuration FROM exercise_sessions es LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN capture_modes cm ON cm.id = es.capture_mode_id LEFT JOIN input_modes im ON im.id = es.input_mode_id LEFT JOIN ruleset_versions rv ON rv.id = es.ruleset_version_id LEFT JOIN exercise_configurations ec ON ec.exercise_session_id = es.id JOIN game_statuses gs ON gs.id = es.status_id WHERE gs.implementation_key = 'ACTIVE'::text`,
);

export const vCatalogTags = pgView("v_catalog_tags", {
  entityKind: text("entity_kind"),
  typeKey: text("type_key"),
  contextKey: text("context_key"),
  axisKey: text("axis_key"),
  tagKey: text("tag_key"),
  tagName: text("tag_name"),
  isPrimary: boolean("is_primary"),
  sortOrder: smallint("sort_order"),
  axisRank: smallint("axis_rank"),
}).as(
  sql`WITH axis_ranks AS ( SELECT t.id AS tag_id, row_number() OVER (PARTITION BY t.tag_axis_id ORDER BY t.sort_order, t.id)::smallint AS axis_rank FROM tags t ) SELECT 'GAME'::text AS entity_kind, gt.implementation_key AS type_key, tc.implementation_key AS context_key, ta.implementation_key AS axis_key, t.implementation_key AS tag_key, t.name AS tag_name, gtt.is_primary, t.sort_order, ar.axis_rank FROM game_type_tags gtt JOIN game_types gt ON gt.id = gtt.game_type_id JOIN tag_contexts tc ON tc.id = gtt.tag_context_id JOIN tags t ON t.id = gtt.tag_id JOIN axis_ranks ar ON ar.tag_id = t.id JOIN tag_axes ta ON ta.id = t.tag_axis_id UNION ALL SELECT 'EXERCISE'::text AS entity_kind, ext.implementation_key AS type_key, 'ROUTINE_STEP'::text AS context_key, ta.implementation_key AS axis_key, t.implementation_key AS tag_key, t.name AS tag_name, ett.is_primary, t.sort_order, ar.axis_rank FROM exercise_type_tags ett JOIN exercise_types ext ON ext.id = ett.exercise_type_id JOIN tags t ON t.id = ett.tag_id JOIN axis_ranks ar ON ar.tag_id = t.id JOIN tag_axes ta ON ta.id = t.tag_axis_id UNION ALL SELECT 'CARD'::text AS entity_kind, rv.implementation_key AS type_key, 'STANDALONE'::text AS context_key, ta.implementation_key AS axis_key, t.implementation_key AS tag_key, t.name AS tag_name, rvt.is_primary, t.sort_order, ar.axis_rank FROM ruleset_version_tags rvt JOIN ruleset_versions rv ON rv.id = rvt.ruleset_version_id JOIN tags t ON t.id = rvt.tag_id JOIN axis_ranks ar ON ar.tag_id = t.id JOIN tag_axes ta ON ta.id = t.tag_axis_id`,
);

export const vCheckoutAnswers = pgView("v_checkout_answers", {
  playerId: uuid("player_id"),
  targetNumber: smallint("target_number"),
  answer: text(),
  responseMs: integer("response_ms"),
  answeredAt: timestamp("answered_at", { withTimezone: true, mode: "string" }),
}).as(
  sql`SELECT player_id, target_number, answer, response_ms, answered_at FROM checkout_answers ca`,
);

export const vConfigurationPresets = pgView("v_configuration_presets", {
  configurationTemplateId: uuid("configuration_template_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  name: text(),
  description: text(),
  configuration: jsonb(),
  isSystemTemplate: boolean("is_system_template"),
}).as(
  sql`SELECT ct.id AS configuration_template_id, ct.player_id, gt.implementation_key AS game_type_key, ct.name, ct.description, ct.configuration, ct.is_system_template FROM configuration_templates ct JOIN game_types gt ON gt.id = ct.game_type_id`,
);

export const vDartAnalytics = pgView("v_dart_analytics", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  intendedTargetNumber: smallint("intended_target_number"),
  intendedZoneKey: text("intended_zone_key"),
  hitTargetNumber: smallint("hit_target_number"),
  hitZoneKey: text("hit_zone_key"),
  score: integer(),
  exactHit: boolean("exact_hit"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, d.intended_target_number, intended_zone.implementation_key AS intended_zone_key, d.hit_target_number, hit_zone.implementation_key AS hit_zone_key, d.score, CASE WHEN d.intended_target_number = d.hit_target_number AND d.intended_zone_id = d.hit_zone_id THEN true ELSE false END AS exact_hit FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id JOIN exercise_sessions es ON es.id = st.exercise_session_id LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN dart_zones intended_zone ON intended_zone.id = d.intended_zone_id LEFT JOIN dart_zones hit_zone ON hit_zone.id = d.hit_zone_id WHERE d.intended_target_number IS NOT NULL AND d.intended_zone_id IS NOT NULL AND p.player_id = es.player_id`,
);

export const vDartLocations = pgView("v_dart_locations", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  inputModeKey: text("input_mode_key"),
  stageId: uuid("stage_id"),
  turnSequence: integer("turn_sequence"),
  turnTotalScore: integer("turn_total_score"),
  dartNumber: smallint("dart_number"),
  hitTargetNumber: smallint("hit_target_number"),
  hitZoneKey: text("hit_zone_key"),
  intendedTargetNumber: smallint("intended_target_number"),
  intendedZoneKey: text("intended_zone_key"),
  score: integer(),
  locationX: numeric("location_x", { precision: 6, scale: 2 }),
  locationY: numeric("location_y", { precision: 6, scale: 2 }),
  radiusMm: numeric("radius_mm"),
  angleDegrees: numeric("angle_degrees"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, im.implementation_key AS input_mode_key, st.id AS stage_id, t.sequence_number AS turn_sequence, t.total_score AS turn_total_score, d.dart_number, d.hit_target_number, hit_zone.implementation_key AS hit_zone_key, d.intended_target_number, intended_zone.implementation_key AS intended_zone_key, d.score, d.location_x, d.location_y, sqrt(power(d.location_x, 2::numeric) + power(d.location_y, 2::numeric)) AS radius_mm, mod(degrees(atan2(d.location_x::double precision, (- d.location_y)::double precision))::numeric + 360::numeric, 360::numeric) AS angle_degrees FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id JOIN exercise_sessions es ON es.id = st.exercise_session_id LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN input_modes im ON im.id = es.input_mode_id LEFT JOIN dart_zones hit_zone ON hit_zone.id = d.hit_zone_id LEFT JOIN dart_zones intended_zone ON intended_zone.id = d.intended_zone_id WHERE d.location_x IS NOT NULL AND d.location_y IS NOT NULL AND p.player_id = es.player_id`,
);

export const vExerciseTemplateCatalog = pgView("v_exercise_template_catalog", {
  exerciseTemplateId: uuid("exercise_template_id"),
  name: text(),
  description: text(),
  exerciseTypeKey: text("exercise_type_key"),
  gameTypeKey: text("game_type_key"),
  gameRulesetVersionKey: text("game_ruleset_version_key"),
  hasDefaultConfiguration: boolean("has_default_configuration"),
  exerciseTypeName: text("exercise_type_name"),
  gameTypeName: text("game_type_name"),
  difficultyLevel: smallint("difficulty_level"),
  exerciseTypeDescription: text("exercise_type_description"),
  gameTypeDescription: text("game_type_description"),
}).as(
  sql`WITH difficulty_levels AS ( SELECT t.id AS tag_id, row_number() OVER (ORDER BY t.sort_order, t.id)::smallint AS difficulty_level FROM tags t JOIN tag_axes ta ON ta.id = t.tag_axis_id WHERE ta.implementation_key = 'DIFFICULTY'::text ) SELECT et.id AS exercise_template_id, et.name, et.description, ext.implementation_key AS exercise_type_key, gt.implementation_key AS game_type_key, grv.implementation_key AS game_ruleset_version_key, et.default_configuration IS NOT NULL AS has_default_configuration, ext.name AS exercise_type_name, gt.name AS game_type_name, COALESCE(template_level.difficulty_level, type_level.difficulty_level) AS difficulty_level, ext.description AS exercise_type_description, gt.description AS game_type_description FROM exercise_templates et JOIN exercise_types ext ON ext.id = et.exercise_type_id LEFT JOIN game_types gt ON gt.id = et.game_type_id LEFT JOIN ruleset_versions grv ON grv.id = et.game_ruleset_version_id LEFT JOIN difficulty_levels template_level ON template_level.tag_id = et.difficulty_tag_id LEFT JOIN LATERAL ( SELECT min(dl.difficulty_level) AS difficulty_level FROM ( SELECT gtt.tag_id FROM game_type_tags gtt JOIN tag_contexts tc ON tc.id = gtt.tag_context_id WHERE et.game_type_id IS NOT NULL AND gtt.game_type_id = et.game_type_id AND tc.implementation_key = 'ROUTINE_STEP'::text UNION ALL SELECT ett.tag_id FROM exercise_type_tags ett WHERE et.game_type_id IS NULL AND ett.exercise_type_id = et.exercise_type_id) owner_tags JOIN difficulty_levels dl ON dl.tag_id = owner_tags.tag_id HAVING count(*) = 1) type_level ON true WHERE et.is_system_template AND ext.is_published`,
);

export const vGameReplay = pgView("v_game_replay", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  stageId: uuid("stage_id"),
  parentStageId: uuid("parent_stage_id"),
  stageSequence: integer("stage_sequence"),
  stageTypeKey: text("stage_type_key"),
  turnSequence: integer("turn_sequence"),
  participantName: text("participant_name"),
  turnTotalScore: integer("turn_total_score"),
  dartNumber: smallint("dart_number"),
  intendedTargetNumber: smallint("intended_target_number"),
  intendedZoneKey: text("intended_zone_key"),
  hitTargetNumber: smallint("hit_target_number"),
  hitZoneKey: text("hit_zone_key"),
  score: integer(),
  participantId: uuid("participant_id"),
  participantTypeKey: text("participant_type_key"),
  locationX: numeric("location_x", { precision: 6, scale: 2 }),
  locationY: numeric("location_y", { precision: 6, scale: 2 }),
  kept: boolean(),
  declaredResultKey: text("declared_result_key"),
  pickedNumbers: smallint("picked_numbers").array(),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, st.id AS stage_id, st.parent_stage_id, st.sequence_number AS stage_sequence, stg.implementation_key AS stage_type_key, t.sequence_number AS turn_sequence, p.display_name AS participant_name, t.total_score AS turn_total_score, d.dart_number, d.intended_target_number, dz1.implementation_key AS intended_zone_key, d.hit_target_number, dz2.implementation_key AS hit_zone_key, d.score, p.id AS participant_id, pt.implementation_key AS participant_type_key, d.location_x, d.location_y, t.kept, dd.implementation_key AS declared_result_key, ARRAY( SELECT dp.target_number FROM dart_picks dp WHERE dp.dart_id = d.id ORDER BY dp.pick_number) AS picked_numbers FROM exercise_sessions es JOIN exercise_stages st ON st.exercise_session_id = es.id JOIN stage_types stg ON stg.id = st.stage_type_id JOIN turns t ON t.exercise_stage_id = st.id JOIN participants p ON p.id = t.participant_id JOIN participant_types pt ON pt.id = p.participant_type_id LEFT JOIN darts d ON d.turn_id = t.id LEFT JOIN dart_zones dz1 ON dz1.id = d.intended_zone_id LEFT JOIN dart_zones dz2 ON dz2.id = d.hit_zone_id LEFT JOIN dart_declarations dd ON dd.id = d.declared_result_id`,
);

export const vPlayerLegFacts = pgView("v_player_leg_facts", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  stageId: uuid("stage_id"),
  totalDartsInLeg: numeric("total_darts_in_leg"),
}).as(
  sql`WITH leg_turns AS ( SELECT t.id AS turn_id, t.exercise_stage_id, count(d.id) AS dart_count FROM turns t JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st_1 ON st_1.id = t.exercise_stage_id JOIN exercise_sessions es_1 ON es_1.id = st_1.exercise_session_id LEFT JOIN darts d ON d.turn_id = t.id WHERE p.player_id = es_1.player_id AND t.completed_at IS NOT NULL GROUP BY t.id, t.exercise_stage_id ) SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, st.id AS stage_id, sum(lt.dart_count) AS total_darts_in_leg FROM leg_turns lt JOIN exercise_stages st ON st.id = lt.exercise_stage_id JOIN stage_types stype ON stype.id = st.stage_type_id JOIN exercise_sessions es ON es.id = st.exercise_session_id LEFT JOIN game_types gt ON gt.id = es.game_type_id WHERE stype.implementation_key = 'LEG'::text GROUP BY es.id, es.player_id, gt.implementation_key, st.id HAVING bool_and(lt.dart_count > 0)`,
);

export const vPlayerProfile = pgView("v_player_profile", {
  playerId: uuid("player_id"),
  displayName: text("display_name"),
  dartsDescription: text("darts_description"),
  dartsWeightGrams: smallint("darts_weight_grams"),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }),
}).as(
  sql`SELECT id AS player_id, display_name, darts_description, darts_weight_grams, updated_at FROM players`,
);

export const vPlayerSettings = pgView("v_player_settings", {
  playerId: uuid("player_id"),
  defaultCaptureModeKey: text("default_capture_mode_key"),
  defaultInputModeKey: text("default_input_mode_key"),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }),
}).as(
  sql`SELECT ps.player_id, cm.implementation_key AS default_capture_mode_key, im.implementation_key AS default_input_mode_key, ps.updated_at FROM player_settings ps LEFT JOIN capture_modes cm ON cm.id = ps.default_capture_mode_id LEFT JOIN input_modes im ON im.id = ps.default_input_mode_id`,
);

export const vPlayerVisitFacts = pgView("v_player_visit_facts", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  stageId: uuid("stage_id"),
  stageTypeKey: text("stage_type_key"),
  turnSequence: integer("turn_sequence"),
  totalScore: integer("total_score"),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  dartCount: bigint("dart_count", { mode: "number" }),
  configuredMaxDartsPerTurn: integer("configured_max_darts_per_turn"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, st.id AS stage_id, stype.implementation_key AS stage_type_key, t.sequence_number AS turn_sequence, t.total_score, t.completed_at, count(d.id) AS dart_count, (ec.configuration ->> 'max_darts_per_turn'::text)::integer AS configured_max_darts_per_turn FROM turns t JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id JOIN exercise_sessions es ON es.id = st.exercise_session_id JOIN stage_types stype ON stype.id = st.stage_type_id LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN exercise_configurations ec ON ec.exercise_session_id = es.id LEFT JOIN darts d ON d.turn_id = t.id WHERE p.player_id = es.player_id AND t.completed_at IS NOT NULL GROUP BY es.id, es.player_id, gt.implementation_key, st.id, stype.implementation_key, t.sequence_number, t.total_score, t.completed_at, ec.configuration`,
);

export const vReplayStages = pgView("v_replay_stages", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  stageId: uuid("stage_id"),
  parentStageId: uuid("parent_stage_id"),
  stageSequence: integer("stage_sequence"),
  stageTypeKey: text("stage_type_key"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, st.id AS stage_id, st.parent_stage_id, st.sequence_number AS stage_sequence, stg.implementation_key AS stage_type_key FROM exercise_sessions es JOIN exercise_stages st ON st.exercise_session_id = es.id JOIN stage_types stg ON stg.id = st.stage_type_id`,
);

export const vRoutineExecution = pgView("v_routine_execution", {
  routineId: uuid("routine_id"),
  routineName: text("routine_name"),
  isSystemTemplate: boolean("is_system_template"),
  playerId: uuid("player_id"),
  routineDescription: text("routine_description"),
  sequenceNumber: integer("sequence_number"),
  exerciseTemplateId: uuid("exercise_template_id"),
  exerciseName: text("exercise_name"),
  exerciseDescription: text("exercise_description"),
  exerciseTypeKey: text("exercise_type_key"),
  exerciseRulesetVersionKey: text("exercise_ruleset_version_key"),
  gameTypeKey: text("game_type_key"),
  gameRulesetVersionKey: text("game_ruleset_version_key"),
  durationValue: integer("duration_value"),
  durationTypeKey: text("duration_type_key"),
  defaultConfiguration: jsonb("default_configuration"),
  stepConfiguration: jsonb("step_configuration"),
}).as(
  sql`SELECT rt.id AS routine_id, rt.name AS routine_name, rt.is_system_template, rt.player_id, rt.description AS routine_description, rs.sequence_number, et.id AS exercise_template_id, et.name AS exercise_name, et.description AS exercise_description, ext.implementation_key AS exercise_type_key, erv.implementation_key AS exercise_ruleset_version_key, gt.implementation_key AS game_type_key, grv.implementation_key AS game_ruleset_version_key, rs.duration_value, dt.implementation_key AS duration_type_key, et.default_configuration, rs.configuration AS step_configuration FROM routine_templates rt JOIN routine_steps rs ON rs.routine_template_id = rt.id JOIN exercise_templates et ON et.id = rs.exercise_template_id JOIN exercise_types ext ON ext.id = et.exercise_type_id JOIN duration_types dt ON dt.id = rs.duration_type_id LEFT JOIN game_types gt ON gt.id = et.game_type_id LEFT JOIN ruleset_versions grv ON grv.id = et.game_ruleset_version_id LEFT JOIN exercise_ruleset_versions erv ON erv.id = et.exercise_ruleset_version_id`,
);

export const vSessionOverview = pgView("v_session_overview", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  gameTypeName: text("game_type_name"),
  statusKey: text("status_key"),
  captureModeKey: text("capture_mode_key"),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  durationSeconds: integer("duration_seconds"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, gt.name AS game_type_name, gs.implementation_key AS status_key, cm.implementation_key AS capture_mode_key, es.started_at, es.completed_at, floor(EXTRACT(epoch FROM COALESCE(es.completed_at, now()) - es.started_at))::integer AS duration_seconds FROM exercise_sessions es LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN capture_modes cm ON cm.id = es.capture_mode_id JOIN game_statuses gs ON gs.id = es.status_id`,
);

export const vStatsDartFacts = pgView("v_stats_dart_facts", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  rulesetVersionKey: text("ruleset_version_key"),
  statusKey: text("status_key"),
  contextKey: text("context_key"),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  stageId: uuid("stage_id"),
  turnSequence: integer("turn_sequence"),
  dartNumber: smallint("dart_number"),
  hitTargetNumber: smallint("hit_target_number"),
  hitZoneKey: text("hit_zone_key"),
  intendedTargetNumber: smallint("intended_target_number"),
  intendedZoneKey: text("intended_zone_key"),
  score: integer(),
  locationX: numeric("location_x", { precision: 6, scale: 2 }),
  locationY: numeric("location_y", { precision: 6, scale: 2 }),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, rv.implementation_key AS ruleset_version_key, gs.implementation_key AS status_key, CASE WHEN ac.activity_id IS NULL THEN 'STANDALONE'::text ELSE 'ROUTINE'::text END AS context_key, es.completed_at, st.id AS stage_id, t.sequence_number AS turn_sequence, d.dart_number, d.hit_target_number, hit_zone.implementation_key AS hit_zone_key, d.intended_target_number, intended_zone.implementation_key AS intended_zone_key, d.score, d.location_x, d.location_y FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id JOIN exercise_sessions es ON es.id = st.exercise_session_id JOIN game_types gt ON gt.id = es.game_type_id JOIN ruleset_versions rv ON rv.id = es.ruleset_version_id JOIN input_modes im ON im.id = es.input_mode_id JOIN game_statuses gs ON gs.id = es.status_id LEFT JOIN activity_configurations ac ON ac.activity_id = es.activity_id LEFT JOIN dart_zones hit_zone ON hit_zone.id = d.hit_zone_id LEFT JOIN dart_zones intended_zone ON intended_zone.id = d.intended_zone_id WHERE im.implementation_key = 'VISUAL_BOARD'::text AND (gs.implementation_key = ANY (ARRAY['COMPLETED'::text, 'ABANDONED'::text])) AND d.location_x IS NOT NULL AND d.location_y IS NOT NULL AND p.player_id = es.player_id`,
);

export const vStatsRoutineRunFacts = pgView("v_stats_routine_run_facts", {
  activityId: uuid("activity_id"),
  playerId: uuid("player_id"),
  routineKey: text("routine_key"),
  routineTemplateId: text("routine_template_id"),
  routineName: text("routine_name"),
  statusKey: text("status_key"),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  durationSeconds: integer("duration_seconds"),
  stepCount: integer("step_count"),
  stepsStarted: integer("steps_started"),
  stepsCompleted: integer("steps_completed"),
  dartCount: integer("dart_count"),
}).as(
  sql`SELECT a.id AS activity_id, a.player_id, COALESCE(ac.configuration ->> 'routineTemplateId'::text, 'name-'::text || md5(COALESCE(ac.configuration ->> 'routineName'::text, ''::text))) AS routine_key, ac.configuration ->> 'routineTemplateId'::text AS routine_template_id, ac.configuration ->> 'routineName'::text AS routine_name, gs.implementation_key AS status_key, a.started_at, a.completed_at, floor(EXTRACT(epoch FROM a.completed_at - a.started_at))::integer AS duration_seconds, jsonb_array_length( CASE WHEN jsonb_typeof(ac.configuration -> 'steps'::text) = 'array'::text THEN ac.configuration -> 'steps'::text ELSE NULL::jsonb END) AS step_count, COALESCE(sf.steps_started, 0) AS steps_started, COALESCE(sf.steps_completed, 0) AS steps_completed, COALESCE(df.dart_count, 0) AS dart_count FROM activities a JOIN activity_configurations ac ON ac.activity_id = a.id JOIN game_statuses gs ON gs.id = a.status_id LEFT JOIN LATERAL ( SELECT count(*)::integer AS steps_started, count(*) FILTER (WHERE step_gs.implementation_key = 'COMPLETED'::text)::integer AS steps_completed FROM exercise_sessions step_es JOIN game_statuses step_gs ON step_gs.id = step_es.status_id WHERE step_es.activity_id = a.id AND step_es.routine_step_sequence_number IS NOT NULL) sf ON true LEFT JOIN LATERAL ( SELECT count(*)::integer AS dart_count FROM exercise_sessions step_es JOIN exercise_stages st ON st.exercise_session_id = step_es.id JOIN turns t ON t.exercise_stage_id = st.id JOIN participants p ON p.id = t.participant_id JOIN darts d ON d.turn_id = t.id WHERE step_es.activity_id = a.id AND p.player_id = a.player_id) df ON true WHERE gs.implementation_key = ANY (ARRAY['COMPLETED'::text, 'ABANDONED'::text])`,
);

export const vStatsRoutineStepFacts = pgView("v_stats_routine_step_facts", {
  sessionId: uuid("session_id"),
  activityId: uuid("activity_id"),
  playerId: uuid("player_id"),
  routineKey: text("routine_key"),
  routineName: text("routine_name"),
  sequenceNumber: integer("sequence_number"),
  stepFingerprint: text("step_fingerprint"),
  stepKey: text("step_key"),
  step: jsonb(),
  exerciseTypeKey: text("exercise_type_key"),
  exerciseRulesetVersionKey: text("exercise_ruleset_version_key"),
  gameTypeKey: text("game_type_key"),
  rulesetVersionKey: text("ruleset_version_key"),
  inputModeKey: text("input_mode_key"),
  statusKey: text("status_key"),
  configuration: jsonb(),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  durationSeconds: integer("duration_seconds"),
  turnCount: integer("turn_count"),
  countedScore: integer("counted_score"),
  dartCount: integer("dart_count"),
}).as(
  sql`SELECT es.id AS session_id, es.activity_id, es.player_id, COALESCE(ac.configuration ->> 'routineTemplateId'::text, 'name-'::text || md5(COALESCE(ac.configuration ->> 'routineName'::text, ''::text))) AS routine_key, ac.configuration ->> 'routineName'::text AS routine_name, es.routine_step_sequence_number AS sequence_number, se.fingerprint AS step_fingerprint, (es.routine_step_sequence_number::text || '-'::text) || se.fingerprint AS step_key, se.element AS step, et.implementation_key AS exercise_type_key, erv.implementation_key AS exercise_ruleset_version_key, gt.implementation_key AS game_type_key, rv.implementation_key AS ruleset_version_key, im.implementation_key AS input_mode_key, gs.implementation_key AS status_key, ec.configuration, es.started_at, es.completed_at, floor(EXTRACT(epoch FROM es.completed_at - es.started_at))::integer AS duration_seconds, COALESCE(tf.turn_count, 0) AS turn_count, COALESCE(tf.counted_score, 0) AS counted_score, COALESCE(df.dart_count, 0) AS dart_count FROM exercise_sessions es JOIN activity_configurations ac ON ac.activity_id = es.activity_id JOIN game_statuses gs ON gs.id = es.status_id JOIN exercise_types et ON et.id = es.exercise_type_id LEFT JOIN exercise_ruleset_versions erv ON erv.id = es.exercise_ruleset_version_id LEFT JOIN game_types gt ON gt.id = es.game_type_id LEFT JOIN ruleset_versions rv ON rv.id = es.ruleset_version_id LEFT JOIN input_modes im ON im.id = es.input_mode_id LEFT JOIN exercise_configurations ec ON ec.exercise_session_id = es.id LEFT JOIN LATERAL ( SELECT e.value AS element, md5(( CASE WHEN jsonb_typeof(e.value -> 'configuration'::text) = 'object'::text THEN e.value #- '{configuration,drawSeed}'::text[] ELSE e.value END - 'sequenceNumber'::text)::text) AS fingerprint FROM jsonb_array_elements( CASE WHEN jsonb_typeof(ac.configuration -> 'steps'::text) = 'array'::text THEN ac.configuration -> 'steps'::text ELSE NULL::jsonb END) e(value) WHERE jsonb_typeof(e.value -> 'sequenceNumber'::text) = 'number'::text AND (e.value ->> 'sequenceNumber'::text) = es.routine_step_sequence_number::text LIMIT 1) se ON true LEFT JOIN LATERAL ( SELECT count(*)::integer AS turn_count, sum(t.total_score)::integer AS counted_score FROM turns t JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id WHERE st.exercise_session_id = es.id AND p.player_id = es.player_id) tf ON true LEFT JOIN LATERAL ( SELECT count(*)::integer AS dart_count FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id WHERE st.exercise_session_id = es.id AND p.player_id = es.player_id) df ON true WHERE (gs.implementation_key = ANY (ARRAY['COMPLETED'::text, 'ABANDONED'::text])) AND es.routine_step_sequence_number IS NOT NULL AND se.element IS NOT NULL`,
);

export const vStatsSessionFacts = pgView("v_stats_session_facts", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  activityId: uuid("activity_id"),
  gameTypeKey: text("game_type_key"),
  rulesetVersionKey: text("ruleset_version_key"),
  inputModeKey: text("input_mode_key"),
  statusKey: text("status_key"),
  contextKey: text("context_key"),
  routineStepSequenceNumber: integer("routine_step_sequence_number"),
  configuration: jsonb(),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  durationSeconds: integer("duration_seconds"),
  turnCount: integer("turn_count"),
  countedScore: integer("counted_score"),
  dartCount: integer("dart_count"),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, es.activity_id, gt.implementation_key AS game_type_key, rv.implementation_key AS ruleset_version_key, im.implementation_key AS input_mode_key, gs.implementation_key AS status_key, CASE WHEN ac.activity_id IS NULL THEN 'STANDALONE'::text ELSE 'ROUTINE'::text END AS context_key, es.routine_step_sequence_number, ec.configuration, es.started_at, es.completed_at, floor(EXTRACT(epoch FROM es.completed_at - es.started_at))::integer AS duration_seconds, COALESCE(tf.turn_count, 0) AS turn_count, COALESCE(tf.counted_score, 0) AS counted_score, COALESCE(df.dart_count, 0) AS dart_count FROM exercise_sessions es JOIN game_types gt ON gt.id = es.game_type_id JOIN ruleset_versions rv ON rv.id = es.ruleset_version_id JOIN input_modes im ON im.id = es.input_mode_id JOIN game_statuses gs ON gs.id = es.status_id LEFT JOIN activity_configurations ac ON ac.activity_id = es.activity_id LEFT JOIN exercise_configurations ec ON ec.exercise_session_id = es.id LEFT JOIN LATERAL ( SELECT count(*)::integer AS turn_count, sum(t.total_score)::integer AS counted_score FROM turns t JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id WHERE st.exercise_session_id = es.id AND p.player_id = es.player_id) tf ON true LEFT JOIN LATERAL ( SELECT count(*)::integer AS dart_count FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id WHERE st.exercise_session_id = es.id AND p.player_id = es.player_id) df ON true WHERE gs.implementation_key = ANY (ARRAY['COMPLETED'::text, 'ABANDONED'::text])`,
);

export const vTrainingCompletions = pgView("v_training_completions", {
  activityId: uuid("activity_id"),
  playerId: uuid("player_id"),
  routineTemplateId: text("routine_template_id"),
  routineName: text("routine_name"),
  completedAt: timestamp("completed_at", {
    withTimezone: true,
    mode: "string",
  }),
}).as(
  sql`SELECT a.id AS activity_id, a.player_id, ac.configuration ->> 'routineTemplateId'::text AS routine_template_id, ac.configuration ->> 'routineName'::text AS routine_name, a.completed_at FROM activities a JOIN activity_configurations ac ON ac.activity_id = a.id JOIN game_statuses gs ON gs.id = a.status_id WHERE gs.implementation_key = 'COMPLETED'::text`,
);

export const vTrainingScheduleDays = pgView("v_training_schedule_days", {
  scheduleId: uuid("schedule_id"),
  playerId: uuid("player_id"),
  scheduleName: text("schedule_name"),
  isActive: boolean("is_active"),
  dayOfWeek: smallint("day_of_week"),
  routineTemplateId: uuid("routine_template_id"),
  routineName: text("routine_name"),
  routineMinutes: integer("routine_minutes"),
}).as(
  sql`SELECT ts.id AS schedule_id, ts.player_id, ts.name AS schedule_name, ts.is_active, d.day_of_week, rt.id AS routine_template_id, rt.name AS routine_name, COALESCE(( SELECT sum(rs.duration_value) AS sum FROM routine_steps rs JOIN duration_types dt ON dt.id = rs.duration_type_id WHERE rs.routine_template_id = rt.id AND dt.implementation_key = 'MINUTES'::text), 0::bigint)::integer AS routine_minutes FROM training_schedule_days d JOIN training_schedules ts ON ts.id = d.training_schedule_id JOIN routine_templates rt ON rt.id = d.routine_template_id`,
);

export const vTrainingSchedules = pgView("v_training_schedules", {
  scheduleId: uuid("schedule_id"),
  playerId: uuid("player_id"),
  name: text(),
  isActive: boolean("is_active"),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }),
  dayCount: integer("day_count"),
}).as(
  sql`SELECT id AS schedule_id, player_id, name, is_active, updated_at, (( SELECT count(*) AS count FROM training_schedule_days d WHERE d.training_schedule_id = ts.id))::integer AS day_count FROM training_schedules ts`,
);

export const vX01CheckoutDarts = pgView("v_x01_checkout_darts", {
  sessionId: uuid("session_id"),
  playerId: uuid("player_id"),
  gameTypeKey: text("game_type_key"),
  rulesetVersionKey: text("ruleset_version_key"),
  configuration: jsonb(),
  stageId: uuid("stage_id"),
  stageSequence: integer("stage_sequence"),
  stageTypeKey: text("stage_type_key"),
  parentStageId: uuid("parent_stage_id"),
  turnId: uuid("turn_id"),
  turnSequence: integer("turn_sequence"),
  turnTotalScore: integer("turn_total_score"),
  turnCompletedAt: timestamp("turn_completed_at", {
    withTimezone: true,
    mode: "string",
  }),
  participantId: uuid("participant_id"),
  dartNumber: smallint("dart_number"),
  hitTargetNumber: smallint("hit_target_number"),
  hitZoneKey: text("hit_zone_key"),
  score: integer(),
  locationX: numeric("location_x", { precision: 6, scale: 2 }),
  locationY: numeric("location_y", { precision: 6, scale: 2 }),
}).as(
  sql`SELECT es.id AS session_id, es.player_id, gt.implementation_key AS game_type_key, rv.implementation_key AS ruleset_version_key, ec.configuration, st.id AS stage_id, st.sequence_number AS stage_sequence, stg.implementation_key AS stage_type_key, st.parent_stage_id, t.id AS turn_id, t.sequence_number AS turn_sequence, t.total_score AS turn_total_score, t.completed_at AS turn_completed_at, t.participant_id, d.dart_number, d.hit_target_number, hit_zone.implementation_key AS hit_zone_key, d.score, d.location_x, d.location_y FROM darts d JOIN turns t ON t.id = d.turn_id JOIN participants p ON p.id = t.participant_id JOIN exercise_stages st ON st.id = t.exercise_stage_id JOIN stage_types stg ON stg.id = st.stage_type_id JOIN exercise_sessions es ON es.id = st.exercise_session_id JOIN game_types gt ON gt.id = es.game_type_id JOIN ruleset_versions rv ON rv.id = es.ruleset_version_id JOIN input_modes im ON im.id = es.input_mode_id LEFT JOIN exercise_configurations ec ON ec.exercise_session_id = es.id LEFT JOIN dart_zones hit_zone ON hit_zone.id = d.hit_zone_id WHERE (gt.implementation_key = ANY (ARRAY['501'::text, 'TUOD'::text, 'ONE_TWENTY_ONE'::text])) AND im.implementation_key = 'VISUAL_BOARD'::text AND p.player_id = es.player_id`,
);
