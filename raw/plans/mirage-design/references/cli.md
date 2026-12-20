# Mirage CLI requirements

Final product contract, 2026-12-20. This document specifies the command set. The CLI is not implemented.

Use these final requirements for implementation. Backend mechanisms remain deferred.

`mirage daemon` runs the daemon. `mirage server` manages simulated machines. Use `memory` as the component group name. Retain DIMM identities in inventory and topology input.

## Command rules

- Run one daemon with `mirage daemon` on the physical host.
- Other commands connect to that daemon through its local Unix socket. Daemon control requires root access.
- Select a context with `--context` or the saved `context use` selection. The flag takes precedence.
- Scope server names and fault lookups to the selected context. Do not search other contexts silently.
- Use one canonical command for each action. Do not add `start` or `stop` aliases for power commands.
- Use `create` for new resources, `set` for persistent configuration changes, and `delete` for permanent removal.
- Use `attach` and `detach` when retaining a disk's identity and data. Use `replace` for a blank replacement.
- Use `revert` to restore captured fault configuration. Use `fault clear` to close a record without component changes.
- Use positional names for existing resources. Server creation uses optional `--name` because Mirage can generate the name.
- Select named server hardware with `--component ID`. Use a positional name for switches and `--slot N` for disks.
- Use full flag names. Repeat `--disk` and `--nic` to declare multiple entries.
- Report invalid input with its field, reason, and expected form.
- Do not prompt for required creation values. Report missing arguments as errors.

Common client options:

| Option | Meaning |
| --- | --- |
| `--context NAME` | Select the context for a scoped resource command |
| `--json` | Return structured results |
| `--timeout DURATION` | Limit client waiting without cancelling an accepted daemon operation |
| `--help` | Show commands, selectors, options, units, defaults, and examples |

Context commands with an explicit positional context name target that context. Console access has native output rather than JSON resource results.

## Complete command set

`SERVER`, `CONTEXT`, and `SWITCH` are resource names. `ID` selects named hardware or a fault record. `PRESET` selects a built-in fault preset.

```text
mirage install
mirage uninstall
mirage daemon
mirage status

mirage context create CONTEXT
mirage context list
mirage context show CONTEXT
mirage context use CONTEXT
mirage context current
mirage context delete CONTEXT

mirage switch list
mirage switch show SWITCH
mirage switch set SWITCH

mirage server create
mirage server list
mirage server show SERVER
mirage server delete SERVER
mirage server resize SERVER
mirage server console SERVER
mirage server logs SERVER

mirage server power-on SERVER
mirage server power-off SERVER
mirage server shutdown SERVER
mirage server reboot SERVER
mirage server reset SERVER
mirage server power-cycle SERVER

mirage server cpu list SERVER
mirage server cpu show SERVER --component ID
mirage server cpu set SERVER --component ID

mirage server memory list SERVER
mirage server memory show SERVER --component ID
mirage server memory set SERVER --component ID

mirage server disk list SERVER
mirage server disk show SERVER --slot N
mirage server disk create SERVER --disk SPEC
mirage server disk detach SERVER --slot N
mirage server disk attach SERVER --slot N
mirage server disk replace SERVER --slot N --disk SPEC
mirage server disk delete SERVER --slot N
mirage server disk set SERVER --slot N

mirage server nic list SERVER
mirage server nic show SERVER --component ID
mirage server nic set SERVER --component ID

mirage server psu list SERVER
mirage server psu show SERVER --component ID
mirage server psu set SERVER --component ID

mirage server fan list SERVER
mirage server fan show SERVER --component ID
mirage server fan set SERVER --component ID

mirage server temperature list SERVER
mirage server temperature show SERVER --component ID
mirage server temperature set SERVER --component ID

mirage server bmc show SERVER
mirage server bmc set SERVER
mirage server bmc credentials SERVER

mirage fault preset list
mirage fault preset show PRESET
mirage fault create PRESET
mirage fault list
mirage fault show ID
mirage fault revert ID
mirage fault clear ID

mirage events
```

## Host commands

| Command | Result |
| --- | --- |
| `install` | Register the daemon service, enable it at host boot, and start it. |
| `uninstall` | Stop and remove the service registration while retaining simulation data. |
| `daemon` | Run the foreground daemon process. |
| `status` | Report service state, readiness, versions, and host resource budgets. |

These commands do not require a selected context. Context listing and selection commands also work without a selected context.

Uninstall requires all simulated machines to be powered off. Reject the command if any machine is powered on. Do not shut down machines automatically.

Keep contexts, disks, fault records, and credentials on uninstall. Do not add an implicit data purge or remove unrelated host dependencies. Exact service installation mechanics are deferred.

### Host file locations

Keep Mirage configuration and persistent data under `/var/lib/mirage/`. Use `/var/lib/mirage/config.json` for daemon configuration. Keep contexts, server metadata, disks, fault records, logs, and BMC credentials under this data root.

Use `/run/mirage/mirage.sock` for the Unix socket. Do not use `/etc/mirage` for Mirage configuration.

Install uses these locations. Uninstall preserves configuration and persistent data.

### Host configuration changes

Read `/var/lib/mirage/config.json` when the daemon starts. Apply edits through a daemon restart. Keep existing VMs running and preserve active faults during that restart.

Apply reserve changes to future starts and allocations. Keep existing VMs and disks when usage exceeds the new budget. Report invalid configuration clearly.

### Host configuration format

Use this agreed JSON format at `/var/lib/mirage/config.json`:

```json
{
  "ram_reserve": {
    "percent": 5,
    "minimum_gib": 2
  },
  "storage_reserve": {
    "percent": 5,
    "minimum_gib": 10
  },
  "bmc": {
    "bind_addresses": [
      "0.0.0.0",
      "::"
    ],
    "port_range": {
      "start": 20000,
      "end": 29999
    }
  },
  "network": {
    "public_ipv4_prefixes": [],
    "public_ipv6_prefixes": []
  },
  "logs": {
    "max_gib": 1
  }
}
```

Missing fields use the agreed defaults. Unknown fields and invalid values return clear errors. Install creates the file if missing and preserves an existing file.

### Unix socket access

Set the Unix socket owner to `root:root` and its permissions to `0600`. Run CLI commands that contact the daemon as root or through `sudo`.

Keep Redfish access separate. Each BMC uses its generated credentials and fixed `operator` username.

### Operation serialization and reconciliation

Serialize conflicting mutations on each affected resource. Different commands that change the same component share its lock. Unrelated components can proceed concurrently. Keep reads available for status and progress inspection.

Protect shared resource budgets and reservations as well. Block conflicting child changes during deletion, topology resize, or replacement. Use one daemon to manage the host state.

After a crash or restart, reconcile persisted metadata with observed resources. Adopt running VMs and preserve current component configuration and fault records. Rebuild process-local coordination and runtime services.

Continue recorded work only when recovery is safe. Preserve ambiguous or partially completed work and report its state. Never repeat destructive provisioning without a confirmed recovery path. Do not rerun fault presets or select new random targets during recovery.

A daemon restart does not automatically restart a guest that shut down. Keep physical host reboot and PSU restoration policies separate.

### Host RAM reserve

Default the host RAM reserve to 5 percent of physical RAM, with a minimum of 2 GiB. Allow configuration through `/var/lib/mirage/config.json`.

Reject a server start when the remaining RAM budget is insufficient. Keep the no-RAM-overcommit rule. Exact per-server memory overhead accounting remains deferred.

### Host storage reserve

Default the storage reserve to 5 percent of the capacity of the filesystem backing `/var/lib/mirage/`. Use a minimum reserve of 10 GiB. Allow configuration through `/var/lib/mirage/config.json`.

Count each disk's full advertised capacity, including disks on stopped servers and retained detached disks. Reject new allocations when the remaining storage budget is insufficient. Keep sparse qcow2 files and the no-storage-overcommit rule.

### BMC port allocation

Default the BMC port range to 20000–29999. Allow configuration through `/var/lib/mirage/config.json`.

During allocation, skip ports already in use and try the next available port. Assign an unused port automatically to each server. Keep it stable across restarts and unique across contexts. Release it when the server is deleted. Return a clear error when no port is available. Do not expose a server creation option to choose the port.

If the saved port is occupied after restart, keep the stored assignment. Log an error and leave that BMC endpoint unavailable. Keep the VM running. Do not silently reassign its port. Edited ranges apply to new allocations without renumbering existing assignments.

### BMC listening addresses

Bind BMC endpoints to the host wildcard IPv4 address `0.0.0.0` and wildcard IPv6 address `::`. Use the same assigned server port for both address families. Listen on IPv6 where enabled on the host.

Allow a host-wide address list in `/var/lib/mirage/config.json` to restrict BMC bindings. Applications connect through `https://HOST_IP:PORT`. Keep CLI control on the Unix socket.

### Host public prefix pool

Configure routed public prefixes once in host configuration through `network.public_ipv4_prefixes` and `network.public_ipv6_prefixes`. Every context inherits the same pool. Keep private L2 networks separate and non-overlapping.

Validate CIDR syntax, address family, duplicate or overlapping pool entries, and overlap with private context subnets. Validate managed public address inputs against this pool. Do not enforce exclusive ownership of individual public IPs across servers.

A guest can claim an address from the shared pool or move it between servers without another Mirage claim command. Host forwarding must discover or learn the destination's current context. Copying identical prefix routes to separate context interfaces is insufficient.

Duplicate guest claims can produce unstable or failed connectivity. Do not promise a fixed winner or prevent conflicts through Mirage allocation locks. The application owns uniqueness and recovery.

The exact forwarding and discovery mechanism remains deferred. Public prefix sharing does not merge private broadcast domains. Context creation does not accept public prefix flags.

### Log and event history

Keep a host-wide maximum of 1 GiB of managed log data by default. Configure it through `logs.max_gib`. Include daemon, provisioning, hypervisor, and event logs in this budget.

Purge the oldest log data internally as needed. Do not depend on external logrotate. Keep fault records, restoration snapshots, counters, and resource metadata outside this pruning policy.

Default log and event inspection to the last 100 retained records. Support `--tail N`. Follow emits that tail and then new records. Use `--tail 0 --follow` for new records only.

## Context commands

| Command | Result |
| --- | --- |
| `create NAME` | Create the private network and switch pair. Inherit the host public prefix pool. |
| `list` | List contexts and indicate the saved selection. |
| `show NAME` | Show subnets, prefixes, gateways, DNS, MTU, multicast policy, switch states, servers, and resource use. |
| `use NAME` | Save the context selection for the CLI user. |
| `current` | Show the effective context and whether a flag or saved selection chose it. |
| `delete NAME` | Delete the context and every resource it owns. |

Context names must be unique on the physical host. Use 1–63 characters: lowercase letters, digits, and hyphens. Start and end with a letter or digit.

Creation options:

```text
--private-ipv4-subnet CIDR
--private-ipv6-subnet CIDR
--mtu NUMBER
--multicast=true|false
```

Use the agreed unused private subnet defaults and private MTU 9000 when omitted. Public prefixes come from host configuration.

Each context owns one network. Multicast defaults to enabled. Guest DNS defaults to Google primary and Cloudflare secondary: IPv4 `8.8.8.8` and `1.1.1.1`, plus IPv6 `2001:4860:4860::8888` and `2606:4700:4700::1111`.

Context network configuration is immutable after creation. This includes private subnets, gateways, DNS, MTU, and multicast policy. Recreate the context to change this configuration. Switch runtime controls and server component operations remain available. Multicast disabling details stay deferred.

Do not add DNS overrides until requested. Keep the agreed default resolvers and the user cloud-init option.

## Server creation

Required inputs are CPU count, RAM size, root password, and at least one disk.

```bash
mirage server create \
  --context atlas-ha \
  --name atlas-1 \
  --cpus 8 \
  --memory 32 \
  --root-password '<password>' \
  --disk size=200 \
  --disk size=200 \
  --nic throughput=25 \
  --nic throughput=25
```

Optional inputs:

```text
--name NAME
--os ubuntu:24.04|ubuntu:26.04
--kernel RELEASE
--topology FILE|base64:CONTENT
--partitioning-schema FILE|base64:CONTENT
--cloud-init FILE|base64:CONTENT
--private-ipv4 ADDRESS
--private-ipv6 ADDRESS
--public-ipv4 ADDRESS
--public-ipv6 ADDRESS
```

The OS defaults to `ubuntu:24.04`. Memory and disk capacities are numeric GiB. Kernel selection follows the agreed HWE policy unless overridden.

Use `--kernel` with an exact full kernel release, such as `6.8.0-147-generic`. Require availability for the selected Ubuntu release. Reject prefixes and ranges. Return an error if unavailable, without fallback.

The server name is also its hostname. Without `--name`, Mirage generates `metal-` followed by ten random lowercase alphanumeric characters.

Repeat `--disk` to declare every disk. Disk fields and defaults:

| Field | Unit | Default |
| --- | --- | --- |
| `size` | GiB | Required |
| `throughput` | MiB/s, combined reads and writes | 500 |
| `iops` | Operations per second, combined reads and writes | 20000 |
| `logical-block-size` | Bytes | 512 |
| `physical-block-size` | Bytes | 4096 |
| `iops-accounting-size` | Bytes | 0, count requests individually |

Each `--nic` creates one NIC. Its numeric `throughput` is Gbit/s in each direction and defaults to 25. Without any NIC entries, create two default NICs. Explicit entries replace that default list.

Validate managed inputs before creating resources. Validate managed public addresses against the host public prefix pool. Leave duplicate public IP claims to the application. Do not inspect user cloud-init for configuration conflicts.

Creation succeeds after disk preparation and VM startup. It does not wait for cloud-init, SSH, ping, or application readiness.

## Server inspection and maintenance

| Command | Result |
| --- | --- |
| `list` | Show names, status, health, CPU count, RAM, private addresses, and active fault counts. |
| `show NAME` | Show inventory, topology, addresses, BMC endpoint, active faults, and the last operation error. |
| `delete NAME` | Power off and delete all server-owned resources. |
| `resize NAME` | Change CPU or RAM configuration while the server is off. |
| `console NAME` | Open the serial console without using guest networking. |
| `logs NAME` | Read Mirage provisioning and hypervisor logs. Support `--tail N` and `--follow`. |

Resize accepts `--cpus`, `--memory`, and optional `--topology`. Require at least one requested change and validate the resulting complete topology. Do not stop or start the server automatically.

`running` means that VM execution is running. It does not prove guest readiness or completion of a reboot. The application checks guest behaviour.

Keep status separate from hardware health. Do not print passwords in ordinary list or show output.

## Commands allowed by server state

| Server state | Allowed changes |
| --- | --- |
| `creating` | None. Let the accepted creation operation finish or fail. |
| `running` | Component and fault operations, disk hot-swap, power actions, and server deletion. CPU and RAM resize remain prohibited. |
| `stopped` | Component and fault operations, disk operations, resize, power-on, power-cycle, and deletion. Power-off and shutdown succeed without changes. Reboot and reset require running. |
| `paused` | Component and fault operations, disk operations, power-off, power-cycle, and deletion. No resize, power-on, shutdown, reboot, or reset. Use power-cycle to restart execution. |
| `deleting` | None. The accepted deletion owns cleanup. A repeated delete returns CONFLICT while deletion continues. |
| `failed` | Server deletion only. Preserve failed creation data for inspection. Do not retry creation or boot a partial installation. |
| `unknown` | None. Return UNAVAILABLE for changes until daemon reconciliation determines the state. |

Return CONFLICT for other commands prohibited by a known state. Do not queue a prohibited command to run after the state changes. Recheck state under the required resource lock before applying changes. Keep normal component validation, target identity checks, reservations, and power prerequisites.

Apply these rules to CLI and Redfish changes. Component setters and server-targeted fault create, revert, and clear follow their server's permissions. Known stopped or paused state does not remove a component operation's own prerequisites. Read-only inspection does not bypass authentication or resource existence checks.

Before context deletion, validate that each child server permits deletion. If any child is creating, deleting, or unknown, reject before deleting any child. Do not use context deletion to cancel active creation or bypass unknown state. Existing resource locks still prevent conflicting work during deletion.

Keep context switch controls scoped to the context. Do not add pause, resume, force, cancel, wait, or manual reconciliation commands. Automatic reconciliation and explicit fault recovery retain their existing rules.

## Power actions

These are server actions, not injected faults. They do not create fault IDs or clear hardware faults.

| Command | Guest involvement | Completion means |
| --- | --- | --- |
| `power-on NAME` | The guest boots after power-on. | The VM has started. |
| `power-off NAME` | No guest cooperation is required. | The VM is powered off. |
| `shutdown NAME` | Ask the guest to shut down gracefully. | The shutdown request was delivered. |
| `reboot NAME` | Ask the guest to reboot gracefully. | The reboot request was delivered. |
| `reset NAME` | Reset the powered-on VM without graceful shutdown. | The virtual reset was issued. |
| `power-cycle NAME` | Power off immediately, wait, then power on. | The off, delay, and start sequence completed. |

Graceful requests can be ignored by an unresponsive guest. Never silently escalate a graceful request to immediate power-off or reset.

The application checks graceful shutdown completion, guest reboot completion, and guest readiness. Do not add a dedicated server wait command.

### Power-cycle

Default delay: 5 seconds. Allow `--delay` to override it.

```bash
mirage server power-cycle atlas-1 --delay 5s
```

1. Power the VM off immediately if it is on.
2. Keep it off for the requested delay.
3. Check whether active faults allow power-on.
4. Start the VM, or return the reason that power-on is blocked.

The simulated PSUs remain in their current state. Redfish remains available unless an existing power or BMC fault makes it unavailable. Do not power-cycle the physical host.

If the server is already off, the explicit power-cycle request still waits and attempts power-on. It requests a final powered-on state.

Power-on and power-off are safe to repeat when already in the requested state. Reset and graceful reboot require a powered-on server.

For complete PSU loss, preserve the actual power state from before the loss. A CLI power-off request while already unpowered is a no-op. It does not replace the saved pre-loss state. Redfish cannot accept power requests while its endpoint is unavailable.

Redfish power actions call the same daemon operations. They must not use a separate power-state implementation.

## Disk commands

All disks belong to a server. Slots start at 0.

| Command | Result |
| --- | --- |
| `list NAME` | Show slots, serials, capacities, performance settings, and faults. |
| `show NAME --slot N` | Show one disk and its hardware identity. |
| `create NAME --disk SPEC` | Create and attach a blank disk in a new slot. |
| `detach NAME --slot N` | Unplug the existing disk and retain its backing file and identity. |
| `attach NAME --slot N` | Reattach that retained disk in its original slot. |
| `replace NAME --slot N --disk SPEC` | Replace a disk with a blank disk and new serial in the same slot. |
| `delete NAME --slot N` | Remove the disk and delete its backing file. |
| `set NAME --slot N` | Change supported disk limits, error conditions, or reported health. |

Disk create and replace reuse the `--disk` specification from server creation. The guest or application owns partitioning and RAID repair after these actions.

Delete is a permanent inventory change. A temporary disk-removal fault keeps the original disk identity and backing data for its defined recovery.

Reverting `disk-disconnect` reattaches that original disk in its original slot. Replacement attaches a blank disk with a new identity. Neither operation partitions the disk or repairs guest RAID.

Performance settings can change while running. Sector sizes are fixed for a disk identity. Use replacement to change sector geometry.

After successful replacement, delete the old backing file and preserve its identity history. Retain the old file and error details if replacement fails.

Disk error percentages, added latency, predictive-failure controls, and the reported-health override are agreed.

`disk set` options:

| Option | Meaning |
| --- | --- |
| `--throughput NUMBER` | Combined read and write MiB/s limit |
| `--iops NUMBER` | Combined read and write operation limit per second |
| `--iops-accounting-size NUMBER` | Reference request size in bytes; 0 counts requests individually |
| `--read-error-percent NUMBER` | Percentage of reads that fail, from 0 to 100 |
| `--write-error-percent NUMBER` | Percentage of writes that fail, from 0 to 100 |
| `--latency DURATION` | Added I/O delay; 0 removes it |
| `--predictive-failure=true\|false` | Report or remove a predictive-failure condition |
| `--health ok\|warning\|critical` | Set reported disk health |

Zero removes a read error percentage, write error percentage, or added latency. Set `--predictive-failure=false` to remove the predictive warning. These changes do not repair guest filesystems or RAID.

Capacity and sector geometry remain creation or replacement inputs. Do not add disk formatting, mounting, or RAID rebuild commands.

## NIC commands

| Command | Result |
| --- | --- |
| `list NAME` | Show guest interface names, MACs, switch groups, limits, and faults. |
| `show NAME --component nic0` | Show one NIC. |
| `set NAME --component nic0 --throughput 10` | Change that NIC's limit to 10 Gbit/s in each direction. |
| `set NAME --component nic0 --link up\|down` | Set the NIC link state manually. |

NIC identity and switch assignment remain stable. These commands do not add NIC hotplug. Manual component controls and fault presets can both change the link state.

Manual component commands and fault presets call the same daemon operations. Reverting a fault restores its captured previous component configuration. This can overwrite a later manual limit or another fault's effects. Fault records and actual component state are reported separately.

NIC impairment controls and the reported-health override are agreed.

`nic set` options:

| Option | Meaning |
| --- | --- |
| `--link up\|down` | Set carrier state |
| `--throughput NUMBER` | Gbit/s limit |
| `--latency DURATION` | Added packet delay |
| `--jitter DURATION` | Delay variation |
| `--loss NUMBER` | Packet loss percentage, from 0 to 100 |
| `--rx-error-percent NUMBER` | Receive I/O error percentage |
| `--tx-error-percent NUMBER` | Transmit I/O error percentage |
| `--flap-interval DURATION\|RANGE` | Fixed interval or a range such as `2s..4s`; 0 disables flapping |
| `--health ok\|warning\|critical` | Set reported NIC health |

Apply delay, jitter, and packet loss in both directions. Do not expose a direction selector. Keep receive and transmit error controls separate.

For a flap interval range, choose a new random interval before each transition. Keep the configured bounds across restarts. The packet-delay `--jitter` option is separate.

Zero disables the corresponding impairment. Stopping flapping leaves the link in its current state. Settings persist until explicitly changed.

A blackhole preset uses 100 percent packet loss. It does not require another manual blackhole setting. Mirage does not provide network isolation between selected machines. The application can configure this inside the guests.

## Named component commands

CPU, memory, PSU, fan, and temperature groups use `list`, `show`, and `set`. Use `--component ID` with show and set. Discover stable IDs through list output and command help. Switch commands use a positional switch name.

`set` changes only supplied fields. Omitted fields keep their current values. Manual changes persist until changed again or overwritten by an explicit fault reversion. These operations do not create fault records.

The component controls below are agreed product requirements. Backend mechanisms remain deferred.

### CPU

CPU entries represent simulated sockets. Report cores, threads, NUMA association, and health. The reported-health override is agreed. Do not expose CPU capacity controls, throttling presets, CPU error injection, or CPU error presets.

| Set option | Meaning |
| --- | --- |
| `--health ok\|warning\|critical` | Set reported CPU health |

Use `server resize` for CPU counts and topology. Do not duplicate those options in `cpu set`.

### Memory

Report each DIMM's identity, GiB capacity, NUMA node, state, and error counters. State, ECC controls, and the health override are agreed.

Do not add memory speed or MT/s limiting controls. This feature is not required.

| Set option | Meaning |
| --- | --- |
| `--state healthy\|failed` | Set the stick's operational condition |
| `--error none\|correctable\|uncorrectable` | Set an ECC error condition |
| `--error-rate NUMBER` | Error events per second |
| `--health ok\|warning\|critical` | Set reported DIMM health |

Use `--error none` to stop future ECC error injection. Do not undo delivered errors or erase error counters.

Failed DIMMs have the agreed live fault effects and are excluded from next-boot usable memory. Recovery does not hot-add memory or restart the guest. Use stopped-server resize and topology input to change the hardware layout.

### PSU

Report each supply's state, input power, voltage readings, and redundancy status. The PSU controls below are agreed.

Use synthetic normal readings of 230 V input and 12 V output. Default voltage jitter is 0 V.

| Set option | Meaning |
| --- | --- |
| `--state healthy\|failed` | Set the supply's operational condition |
| `--input-power present\|absent` | Simulate whether input power is available |
| `--input-voltage NUMBER` | Report input voltage in volts |
| `--output-voltage NUMBER` | Report output voltage in volts |
| `--voltage-jitter NUMBER` | Output voltage variation of plus or minus the configured number of volts |
| `--health ok\|warning\|critical` | Set reported PSU health |

A failed supply or absent input makes that PSU unavailable. One available PSU keeps the server running. Losing both cuts power and makes Redfish unavailable. Restore the previous server power state when sufficient power returns.

Voltage readings and health overrides affect reporting without automatically failing a supply.

### Fan

Report each fan's identity, operational state, speed, and health. The fan controls below are agreed.

Create five fans by default: `fan-0` through `fan-4`. Use a synthetic normal reading of 5000 RPM.

| Set option | Meaning |
| --- | --- |
| `--state healthy\|failed` | Set the fan condition |
| `--rpm NUMBER` | Report fan speed |
| `--health ok\|warning\|critical` | Set reported fan health |

Change only supplied fields. Recovery requires explicit changes. Do not automatically raise temperatures, throttle CPUs, or power off the server after a fan fault.

### Temperature

Report each sensor's identity, associated component, reading, and health. The temperature controls below are agreed.

Provide an inlet sensor and one sensor per CPU socket, DIMM, and disk. Synthetic normal readings are 25 degrees Celsius for inlet, 40 for CPU, 35 for DIMM, and 30 for disk. These are simulation defaults. Do not model automatic heating or cooling.

| Set option | Meaning |
| --- | --- |
| `--temperature NUMBER` | Report a temperature in degrees Celsius |
| `--health ok\|warning\|critical` | Set reported sensor health |

Readings and reported health stay as set until explicitly changed. High temperature does not automatically throttle or power off the server.

Keep temperature controls in this group. Do not add another generic sensor setter with the same editable fields.

## Switch commands

Use the root `mirage switch` group. Switches belong to the selected context. Select it through `--context` or the saved context selection. Do not require a positional context name.

`switch list` shows the two managed switches. `show SWITCH` reports one switch's ports and state. Use `set SWITCH --state up|down` to change its runtime state. This command format is agreed. The managed pair is fixed. Do not expose switch creation or deletion.

## Control option rules

- Reported-health overrides are agreed for CPU, memory, disks, NICs, PSUs, fans, and temperature sensors. They change reporting only. Operational fields control availability, errors, and performance. Health overrides do not clear faults or counters.
- Error percentages are from 0 to 100. Zero disables that error setting.
- Error rates are nonnegative events per second. Error mode `none` removes the configured error condition.
- Latency and jitter are durations such as `50ms`. Zero removes the setting.
- Throughput and IOPS limits stay positive. Do not overload zero to mean both disabled and unlimited.
- Error counters and event history are read-only. Do not add counter reset flags.
- A command requires an explicit component selector. Do not guess which hardware to change.
- Existing configuration validation still applies. User cloud-init conflict checks remain excluded.
- Component controls and presets share the same option names and units where they express the same value.

## BMC commands

| Command | Result |
| --- | --- |
| `show NAME` | Show the assigned HTTPS endpoint, `operator` username, certificate path, and availability. |
| `set NAME` | Set BMC availability or response latency. |
| `credentials NAME` | Return the endpoint, fixed username, and generated password. |

Mirage assigns the port and password. There is no creation option to choose a BMC port. The credentials command works through the Unix socket even when the simulated BMC is unavailable.

Use HTTPS with a generated, persistent self-signed certificate. The local application can trust the certificate provided through the CLI. Support Basic authentication and Redfish session login. Keep sessions in memory and require clients to log in again after a daemon restart.

The agreed `bmc set` options are `--state available|unavailable` and `--latency DURATION`. Unavailable makes Redfish unreachable without powering off the machine. Available restores access only when sufficient PSU power is available. Latency adds response delay, and zero removes it. Settings persist until explicitly changed.

The BMC is a singleton, so it does not need a component selector. Complete PSU loss can still make it unavailable under the agreed power model.

## Fault commands

| Command | Result |
| --- | --- |
| `preset list` | List the built-in preset catalogue. |
| `preset show PRESET` | Show its component operations, parameters, and expected effects. |
| `create PRESET` | Capture configuration, run the preset, and return a fault ID and target identities. |
| `list` | List active faults. Use `--all` for history and `--server NAME` to filter. |
| `show ID` | Show targets, parameters, captured configuration, timestamps, current component state, and errors. |
| `revert ID` | Restore captured component configuration and mark the record reverted. |
| `clear ID` | Close the active record without changing components. Keep its history. |

### Memory presets

These preset names, health settings, and default rates are agreed. Use the `memory-` prefix to match the component command group. Keep individual stick IDs such as `dimm-0`.

| Preset | Component changes |
| --- | --- |
| `memory-failure` | Set stick state to failed and reported health to critical. |
| `memory-correctable-error` | Enable correctable ECC errors at the selected rate and set reported health to warning. |
| `memory-uncorrectable-error` | Enable uncorrectable ECC errors at the selected rate and set reported health to critical. |

For ECC presets, default `--error-rate` to 1 event per second per selected DIMM. Allow the caller to supply another rate. Repeat `--component ID` for exact sticks or use `--count N` for distinct random eligible sticks. Omit both to select one random eligible stick. Keep selected identities fixed across recovery.

### Disk presets

These preset names, mappings, and defaults are agreed.

| Preset | Component changes |
| --- | --- |
| `disk-disconnect` | Simulate loss of the disk connection by detaching the original disk. Retain its data and identity. |
| `disk-read-error` | Set read errors to 100 percent by default and health to critical. |
| `disk-write-error` | Set write errors to 100 percent by default and health to critical. |
| `disk-io-error` | Set both read and write errors to 100 percent by default and health to critical. |
| `disk-slow` | Apply supplied slowdown settings or select random defaults. Set health to warning. |
| `disk-predictive-failure` | Set predictive failure to true and reported health to warning. |

Allow error percentages to be overridden through the matching component option names.

For `disk-slow`, use these agreed random defaults when no slowdown parameters are supplied:

| Setting | Random default |
| --- | --- |
| Throughput | 10–50 percent of the disk's current limit. |
| IOPS | 10–50 percent of the disk's current limit. |
| Latency | Current added latency plus a random 10–100 ms. |

If no slowdown parameters are supplied, select all three values. If any are supplied, apply only supplied settings and retain the others. Random defaults must use valid positive limits without increasing existing limits.

Select values once per target disk when creating the fault. Record and show the chosen values. Do not reroll on restart or add a seed option.

For disk presets, repeat `--slot N` to select exact disks. Without slots, use `--count N` to select that many distinct random eligible disks. Without either selector, select one random eligible disk. Do not combine slots with count. Reject duplicate or invalid slots.

Reverting the disconnect reattaches the retained original disk. Do not treat replacement as a fault preset. Reversion does not repair guest filesystems or RAID.

### NIC presets

These preset names, mappings, default values, and target selection rules are agreed.

| Preset | Component changes |
| --- | --- |
| `nic-down` | Set the link down, disable link flapping, and report critical health. |
| `nic-flap` | Alternate link up/down at random intervals from 2 to 4 seconds by default. Report warning health. |
| `nic-loss` | Set packet loss to 10 percent by default and report warning health. |
| `nic-delay` | Add 100 ms packet delay by default, with optional jitter, and report warning health. |
| `nic-rx-error` | Set receive errors to 5 percent by default and report warning health. |
| `nic-tx-error` | Set transmit errors to 5 percent by default and report warning health. |
| `nic-slow` | Set throughput to an explicit value or a random 10–50 percent of its current limit. Report warning health. |
| `nic-blackhole` | Set packet loss to 100 percent and report critical health. Leave carrier state unchanged. |

Use the matching component option names to override configurable preset values. Delay, jitter, and loss always apply in both directions. Keep receive and transmit errors separate. Do not add a direction selector.

For `nic-flap`, sample a new interval for each transition. Allow a fixed duration or range through `--flap-interval`, such as `2s..4s`.

For random throughput, choose a valid positive value without increasing the existing limit. Choose and record the parameter value once per target NIC. Do not reroll on restart or add a seed option.

Use the same target rules as disk presets. Repeat `--component ID` for exact NICs. Use `--count N` for distinct random eligible NICs. Omit both to select one random eligible NIC. Reject duplicate targets or combining exact targets with count. Preserve the selected identities across recovery.

### PSU presets

These preset names, mappings, defaults, and target selection rules are agreed.

| Preset | Component changes |
| --- | --- |
| `psu-failure` | Set supply state to failed and reported health to critical. |
| `psu-input-loss` | Set input power to absent and reported health to critical. |
| `psu-undervoltage` | Set output voltage to 10 V by default and reported health to warning. |
| `psu-overvoltage` | Set output voltage to 14 V by default and reported health to warning. |
| `psu-unstable-voltage` | Set output voltage jitter to plus or minus 1 V by default. Report warning health. |

Use `--input-voltage` or `--output-voltage` to choose readings for undervoltage and overvoltage. Apply the preset's default output reading only when neither voltage option is supplied. Use `--voltage-jitter` to override unstable-voltage variation.

Use the same target selection as disks and NICs. Repeat `--component ID` for exact supplies. Use `--count N` for distinct random eligible supplies. Omit both to select one random eligible supply. Reject duplicate targets or combining exact targets with count.

Voltage presets change readings and health without automatically failing supplies. Failure and input loss affect power availability. Keep the agreed redundant PSU and power recovery behaviour.

### Fan presets

These preset names, mappings, defaults, and target selection rules are agreed.

| Preset | Component changes |
| --- | --- |
| `fan-failure` | Set state to failed, reported speed to 0 RPM, and reported health to critical. |
| `fan-slow` | Set an explicit RPM or a random 20–50 percent of the current RPM. Report warning health. |

Use `--rpm` to specify the speed for `fan-slow`. Without it, choose and record a random positive speed once per selected working fan. Keep the selected value across recovery. Do not increase the existing speed through random selection.

Use the same target selection pattern as disks, NICs, and PSUs. Repeat `--component ID` for exact fans. Use `--count N` for distinct random eligible fans. Omit both to select one random eligible fan. Reject duplicate targets or combining exact targets with count.

Neither preset automatically raises temperatures, throttles CPUs, or powers off the machine. Reversion restores captured fan configuration.

### Temperature presets

These preset names, mappings, default readings, and target selection rules are agreed.

| Preset | Component changes |
| --- | --- |
| `temperature-high` | Set an elevated reading and reported health to warning. |
| `temperature-critical` | Set a critical reading and reported health to critical. |

Use these synthetic default readings in degrees Celsius:

| Sensor | High | Critical |
| --- | --- | --- |
| Inlet | 40 | 50 |
| CPU | 85 | 100 |
| DIMM | 70 | 85 |
| Disk | 60 | 75 |

Use `--temperature NUMBER` to override the reading. These values are simulation defaults. They do not define physical hardware limits or automatic thermal reactions.

Use the same target selection pattern as other sensor presets. Repeat `--component ID` for exact sensors. Use `--count N` for distinct random eligible sensors. Omit both to select one random eligible sensor. Keep selected identities fixed across recovery.

Both presets affect reported readings and health. They do not automatically change fan speeds, throttle CPUs, or power off the machine. Reversion restores captured sensor configuration.

### Switch preset

Keep one agreed switch preset: `switch-down`. It invokes the same state change as `mirage switch set SWITCH --state down`.

A down switch makes all attached NIC links unavailable. The other switch keeps working. Switching both down removes connectivity through both simulated switches without changing machine power or directly disabling BMC endpoints.

Reversion restores the captured switch state. It does not change individual NIC configuration. A NIC whose own link state is down remains down when the switch recovers.

Use the selected context or `--context NAME`. Do not require or accept `--server` for switch presets. Repeat `--component ID` for exact switches. Use `--count N` for distinct random eligible switches. Omit both to select one random eligible switch. Keep selected identities fixed across recovery.

Do not add inter-switch link presets.

### BMC presets

These preset names, mappings, and defaults are agreed.

| Preset | Component changes |
| --- | --- |
| `bmc-unavailable` | Set BMC state to unavailable without changing machine power. |
| `bmc-slow` | Add 500 ms response latency by default. Allow an override through `--latency`. |

Require `--server NAME`. Each server has one BMC. Do not accept `--component`, `--slot`, or `--count` for these presets.

The CLI remains accessible through the daemon's Unix socket when the simulated BMC is unavailable. Complete PSU loss can still prevent Redfish access regardless of the configured BMC state.

Reversion restores captured BMC configuration. It does not clear other faults or override the PSU power model.

### Target selection

Presets invoke the same component operations exposed by manual component commands. They coordinate selection, configuration capture, and explicit reversion inside the daemon.

```bash
mirage fault create nic-down --server atlas-1 --component nic0
mirage fault create memory-failure --server atlas-1 --component dimm-0 --component dimm-2
mirage fault create memory-failure --server atlas-1 --count 2
mirage fault create disk-read-error --server atlas-1 --slot 0 --slot 2
mirage fault create disk-slow --server atlas-1 --count 2
mirage fault create disk-slow --server atlas-1
mirage fault create psu-failure --server atlas-1 --component psu-0
mirage fault create switch-down --component switch-a
```

Select exact components or request a count, not both. Count selection is random and has no seed option. Hardware presets default to one random eligible target when exact selectors and count are omitted. BMC presets target the selected server's single BMC without a component or count selector. Never interpret an omitted selector as all hardware.

Record and return the selected components. Preserve their identities across recovery rather than selecting again.

Resolve disk slots to the current disk identity when the fault is accepted. A later replacement must not inherit that fault.

Evaluate random eligibility from operational state and preset preconditions. A failure preset skips parts already failed. Reported health alone does not decide eligibility. Exclude targets already carrying that same active preset. Return a clear error if too few eligible targets remain.

Keep fault targets bound to instance identity. Replacement hardware gets a new instance ID even when it reuses a name or slot. Preserve identities for unchanged parts during topology edits. Never apply an old snapshot to replacement hardware. Keep the old record until explicit clear, successful reversion, or owner deletion.

Each preset documents its parameters through `fault preset show` and command help. Reject unavailable guest-visible behaviour rather than reporting a sensor-only substitute as success.

Use `--server NAME` for server component presets. Use the selected context for switch presets. Support repeatable `--component ID`, repeatable disk `--slot N`, or random `--count N` as appropriate to that preset. Mode-specific value flags reuse the component set options.

Do not add preset creation or editing commands. The catalogue consists of built-in presets. Fault record creation and component configuration remain separate operations.

Fault records remain open until explicitly reverted, cleared, or their owning resource is deleted. There is no fault duration, expiry timestamp, or automatic cancellation. Reboots and daemon restarts do not revert faults. Reversion does not reverse guest crashes or repair damaged guest state.

Clear marks the record cleared and removes it from active listings. It does not restore configuration or undo effects. Current component configuration still survives restart. Keep the closed record in history under `fault list --all`.

On explicit reversion, restore the captured component configuration without merging later changes. This can overwrite manual changes or another fault's effects. Keep other fault records independent. Keep target identity checks so old faults cannot modify replacement hardware.

Persist current component configuration after each change. Restore that configuration during recovery rather than rerunning presets or reverting them automatically. Preserve the recorded targets and snapshots.

Repeated reversion of an already-reverted fault succeeds without changing hardware. If reversion fails, report the error and preserve an accurate state record.

Validate all selected targets and parameters before changing anything. If application fails during an operation, stop and keep changes already made. Do not roll them back automatically. Return a nonzero error with the fault ID and per-target results. Preserve the record so the user can inspect it and explicitly revert affected targets.

## Events

`mirage events` shows context resource changes, power actions, fault transitions, and simulated hardware health events. Support `--server NAME`, `--tail N`, and `--follow`.

Use events to inspect what happened. Use current status and inventory to inspect what is true now. Guest application logs remain the application's responsibility.

## Output and automation

See [the JSON output contract](json-output.md) for resource fields, fault states, action results, and stream records.

- Human-readable output is the default. Keep common list output compact.
- `--json` returns structured success results on stdout. Lists return arrays and individual resources return objects.
- Send human progress to stderr outside JSON mode. With `--json`, suppress human progress and return one JSON error object on stderr.
- Logs and events return one JSON object per record in JSON mode, with or without follow.
- Use exit code 0 for success and 1 for command failure.
- Require `error.code` and `error.message`. Include `field`, `resource`, or `details` when applicable. Partial-failure details include the fault ID and per-target results.
- Keep credentials out of normal inspection output. Return the BMC password only through the explicit credentials command.

Stable error codes: `INVALID_ARGUMENT`, `NOT_FOUND`, `CONFLICT`, `RESOURCE_EXHAUSTED`, `UNSUPPORTED`, `UNAVAILABLE`, `TIMEOUT`, `PARTIAL_FAILURE`, and `INTERNAL`.

Example validation error:

```json
{
  "error": {
    "code": "INVALID_ARGUMENT",
    "field": "dimms[2].numa_node",
    "message": "NUMA node 4 does not exist"
  }
}
```

The CLI waits for the daemon operation's defined completion. Optional `--timeout` limits client waiting. Once accepted, the daemon operation continues after client timeout or disconnect.

After a lost connection, inspect the resource before retrying. Creating an existing server name returns a conflict. Do not create another server or guess a new name automatically.

## Implementation checks

Verify the required guest-visible effects, shared public forwarding, restart recovery, resource budgets, and installation behavior. Multicast-disable details remain deferred. The product contract does not claim these mechanisms have been proven.
