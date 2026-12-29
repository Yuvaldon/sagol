// The two files that load a platoon through the app's own import (D-171, D-502): its soldiers, then, once the rotation
// exists, each soldier's days at home and the requests already approved. Each entry is an ordinary command.

export interface LoadSoldier {
  readonly first: string
  readonly last: string
  readonly personalId: string | null
  readonly email: string | null
}

export interface LoadLeave {
  readonly soldierId: string
  readonly typeId: string
  readonly from: string
  readonly to: string
  readonly reason: string | null
}

export function soldiersFile(soldiers: readonly LoadSoldier[], unitId: string, from: string): string {
  return JSON.stringify({
    operations: soldiers.map((soldier) => ({
      command: 'create_soldier',
      input: {
        id: crypto.randomUUID(),
        first_name: soldier.first,
        last_name: soldier.last,
        nickname: null,
        command_rank_id: null,
        status: 'active',
        properties: {},
        private: soldier.personalId === null && soldier.email === null ? null : { personal_id: soldier.personalId, invite_email: soldier.email, phone: null },
        membership: { id: crypto.randomUUID(), unit_id: unitId, valid_from: from },
      },
    })),
  })
}

export function leavesFile(leaves: readonly LoadLeave[], rotationId: string): string {
  return JSON.stringify({
    operations: leaves.map((leave) => ({
      command: 'create_leave',
      input: {
        id: crypto.randomUUID(),
        soldier_id: leave.soldierId,
        deployment_id: rotationId,
        start_date: leave.from,
        end_date: leave.to,
        leave_type_id: leave.typeId,
        availability_effect_override: null,
        reason: leave.reason,
        properties: {},
        as_approved: true,
        acknowledged_rule_ids: [],
        comment: null,
      },
    })),
  })
}
