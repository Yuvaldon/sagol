/**
 * The parts of the interface before the owner's round of January 2027, and the files that still stand on them (D-586). New work is
 * built of the parts of the round: a screen that is rebuilt leaves this list, and none joins it. What replaces each is in
 * docs/Design.md, "The parts to build from".
 */
const PARTS = {
  primitives: ['SelectField', 'fields', 'TextAreaField', 'ChoiceList', 'ChipsField', 'DateField', 'ColorField', 'IconField'],
  patterns: ['EntityForm', 'CreateInPlace', 'ActionMenu', 'ArchivedSection', 'Drawer'],
}

const STANDING = [
  'src/ui/board/day/OwnNote.tsx',
  'src/ui/modules/access/GrantForm.tsx',
  'src/ui/modules/access/GrantRows.tsx',
  'src/ui/modules/access/RankBindingsModule.tsx',
  'src/ui/modules/access/RolesModule.tsx',
  'src/ui/modules/access/ScopeFields.tsx',
  'src/ui/modules/command-ranks/CommandRanksModule.tsx',
  'src/ui/modules/deployments/DeploymentForm.tsx',
  'src/ui/modules/deployments/DeploymentMembersForm.tsx',
  'src/ui/modules/deployments/DeploymentsModule.tsx',
  'src/ui/modules/leave-types/LeaveTypeGroupsModule.tsx',
  'src/ui/modules/leave-types/LeaveTypesModule.tsx',
  'src/ui/modules/leaves/LeaveBatchForm.tsx',
  'src/ui/modules/leaves/LeaveDuplicateForm.tsx',
  'src/ui/modules/leaves/LeaveEditForm.tsx',
  'src/ui/modules/leaves/LeaveRoundPlanner.tsx',
  'src/ui/modules/leaves/LeaveSheetForm.tsx',
  'src/ui/modules/leaves/LeaveStepDialog.tsx',
  'src/ui/modules/leaves/LeaveThread.tsx',
  'src/ui/modules/leaves/typeOptions.ts',
  'src/ui/modules/presence/DashboardModule.tsx',
  'src/ui/modules/presence/DayReportDialog.tsx',
  'src/ui/modules/properties/PropertiesModule.tsx',
  'src/ui/modules/rules/RuleForm.tsx',
  'src/ui/modules/setup/TemplateWizard.tsx',
  'src/ui/modules/soldiers/SenioritySection.tsx',
  'src/ui/modules/soldiers/SoldierForms.tsx',
  'src/ui/modules/soldiers/SoldierPage.tsx',
  'src/ui/modules/soldiers/SoldierTags.tsx',
  'src/ui/modules/soldiers/rankOptions.ts',
  'src/ui/modules/soldiers/unitOptions.ts',
  'src/ui/modules/tags/TagCategoriesModule.tsx',
  'src/ui/modules/tags/TagsModule.tsx',
  'src/ui/modules/unit-levels/UnitLevelsModule.tsx',
  'src/ui/modules/units/UnitActions.tsx',
  'src/ui/modules/units/UnitChart.tsx',
  'src/ui/modules/units/UnitForms.tsx',
  'src/ui/modules/units/UnitTree.tsx',
  'src/ui/modules/units/UnitsModule.tsx',
  'src/ui/shell/LinkRequest.tsx',
  'src/ui/shell/ModuleDrawer.tsx',
  'src/ui/shell/OnboardingScreen.tsx',
  'src/ui/shell/PersonDrawer.tsx',
  'src/ui/shell/RuleBuilder.tsx',
  'src/ui/shell/SavedViewsSection.tsx',
  'src/ui/shell/SavedViewsSheet.tsx',
  'src/ui/shell/SignInScreen.tsx',
  'src/ui/shell/WindowNavigator.tsx',
  'src/ui/shell/filterFields.ts',
  'src/ui/shell/manage/AddSoldiersPage.tsx',
  'src/ui/shell/manage/JoinDrawer.tsx',
  'src/ui/shell/manage/MoveDialog.tsx',
  'src/ui/shell/manage/RuleDrawer.tsx',
  'src/ui/shell/manage/SoldiersPage.tsx',
  'src/ui/shell/people/PeopleScreen.tsx',
  'src/ui/shell/people/PersonEdit.tsx',
  'src/ui/shell/people/PersonRow.tsx',
  'src/ui/shell/person/Profile.tsx',
  'src/ui/shell/person/TagPicker.tsx',
  'src/ui/shell/person/useCardActions.tsx',
  'src/ui/shell/testing/ViewAsDrawer.tsx',
]

const escaped = (path) => path.replaceAll('.', '\\.')

module.exports = {
  oldParts: Object.entries(PARTS).map(([folder, names]) => `^src/ui/${folder}/(${names.join('|')})\\.tsx?$`),
  // The old parts are made of one another.
  standsOnOldParts: ['^src/ui/(primitives|patterns)/', '\\.test\\.tsx?$', ...STANDING.map((file) => `^${escaped(file)}$`)],
}
