import * as migration_20261027_203229_cms_payload_core from './20261027_203229_cms_payload_core';
import * as migration_20261027_213624_lms_course_model from './20261027_213624_lms_course_model';
import * as migration_20261027_214746_lms_learner_records from './20261027_214746_lms_learner_records';
import * as migration_20261028_213731_cms_whitespace_learning_identity from './20261028_213731_cms_whitespace_learning_identity';
import * as migration_20261029_093130_cms_media from './20261029_093130_cms_media';
import * as migration_20261121_144842_ws1_staff_roles from './20261121_144842_ws1_staff_roles';
import * as migration_20261121_150246_ws2_lesson_files from './20261121_150246_ws2_lesson_files';
import * as migration_20261121_151815_ws3_threads from './20261121_151815_ws3_threads';
import * as migration_20261121_152957_ws4_notes from './20261121_152957_ws4_notes';
import * as migration_20261121_154918_ws6_academy_branding from './20261121_154918_ws6_academy_branding';
import * as migration_20261121_161300_ap1_access from './20261121_161300_ap1_access';

export const migrations = [
  {
    up: migration_20261027_203229_cms_payload_core.up,
    down: migration_20261027_203229_cms_payload_core.down,
    name: '20261027_203229_cms_payload_core',
  },
  {
    up: migration_20261027_213624_lms_course_model.up,
    down: migration_20261027_213624_lms_course_model.down,
    name: '20261027_213624_lms_course_model',
  },
  {
    up: migration_20261027_214746_lms_learner_records.up,
    down: migration_20261027_214746_lms_learner_records.down,
    name: '20261027_214746_lms_learner_records',
  },
  {
    up: migration_20261028_213731_cms_whitespace_learning_identity.up,
    down: migration_20261028_213731_cms_whitespace_learning_identity.down,
    name: '20261028_213731_cms_whitespace_learning_identity',
  },
  {
    up: migration_20261029_093130_cms_media.up,
    down: migration_20261029_093130_cms_media.down,
    name: '20261029_093130_cms_media',
  },
  {
    up: migration_20261121_144842_ws1_staff_roles.up,
    down: migration_20261121_144842_ws1_staff_roles.down,
    name: '20261121_144842_ws1_staff_roles',
  },
  {
    up: migration_20261121_150246_ws2_lesson_files.up,
    down: migration_20261121_150246_ws2_lesson_files.down,
    name: '20261121_150246_ws2_lesson_files',
  },
  {
    up: migration_20261121_151815_ws3_threads.up,
    down: migration_20261121_151815_ws3_threads.down,
    name: '20261121_151815_ws3_threads',
  },
  {
    up: migration_20261121_152957_ws4_notes.up,
    down: migration_20261121_152957_ws4_notes.down,
    name: '20261121_152957_ws4_notes',
  },
  {
    up: migration_20261121_154918_ws6_academy_branding.up,
    down: migration_20261121_154918_ws6_academy_branding.down,
    name: '20261121_154918_ws6_academy_branding',
  },
  {
    up: migration_20261121_161300_ap1_access.up,
    down: migration_20261121_161300_ap1_access.down,
    name: '20261121_161300_ap1_access'
  },
];
