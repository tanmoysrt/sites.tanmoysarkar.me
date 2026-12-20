# Mirage JSON output contract

Design contract, 2026-12-20. These outputs are not implemented.

## Common rules

Use snake_case field names. Keep a field's type consistent between commands. Clients can ignore additional output fields. Keep unknown input fields invalid under the agreed input validation policy.

Resource lists return arrays. An empty list returns `[]`. Show, create, and set return resource objects. Use the same resource shape for creation and later inspection. Lists can return the documented summary shape.

Use JSON numbers for numeric values and booleans for conditions. Use `null` for an unavailable scalar value. Keep collection fields as arrays or objects. Do not substitute empty strings for unknown values.

Use UTC RFC 3339 timestamps. Treat instance and fault IDs as opaque strings. Keep resource names separate from instance identity.

Use explicit unit suffixes: `_gib`, `_mib_per_second`, `_gbit_per_second`, `_bytes`, `_ms`, `_v`, and `_c`. Durations in JSON are numeric milliseconds. Fractional milliseconds are allowed. CLI duration syntax remains unchanged.

## Host status

Status returns `daemon`, `versions`, `resources`, `context_count`, and `server_count`.

The daemon object contains `status`, `ready`, `socket`, and `last_error`. Status is `running`, `reconciling`, or `unavailable`. Versions contains `cli` and `daemon` version strings. Use null for a version that cannot be obtained.

Resources contains `ram` and `storage` budget objects. Each contains `total_gib`, `reserved_gib`, `allocated_gib`, and `available_gib`. These are Mirage admission budgets. Exact overhead accounting remains a backend design item.

The status command can successfully report an unavailable daemon. In that case, readiness is false. Use null for unavailable counts and budgets, and include the diagnostic error. Successful inspection returns exit zero even when readiness is false.

## Context resources

Context summaries contain `id`, `name`, `selected`, `server_count`, and `last_error`. Selected identifies the saved CLI context selection.

Context show and create add `network` and `switches`. Network contains `private_ipv4_subnet`, `private_ipv6_subnet`, `gateway_ipv4`, `gateway_ipv6`, `mtu`, `multicast`, and `dns`. DNS contains ordered `ipv4` and `ipv6` address arrays.

Network also contains `public_ipv4_prefixes` and `public_ipv6_prefixes`. These are inherited views of the host pool. They are not independent context settings. Switches contains the two switch resource objects.

Context current and use return `context` and `source`. Source is `flag` or `saved`. Keep the existing error when no source selects a context.

## Server resources

Server summaries contain these fields:

| Field | Meaning |
| --- | --- |
| `id` | Stable server instance ID. |
| `name` | Server name within its context. |
| `context` | Context name. |
| `status` | Creating, running, stopped, paused, deleting, failed, or unknown, expressed in lowercase. |
| `health` | `ok`, `warning`, `critical`, or `unknown`. |
| `cpus` | Configured virtual CPU count. |
| `memory_gib` | Configured memory capacity. |
| `os` | Selected Ubuntu identifier. |
| `kernel` | Provisioned full kernel release, or null before it is known. |
| `active_fault_count` | Number of fault records that are not closed. |
| `last_error` | Most recent recorded operation error, or null. |

Server show and create return the detailed resource. It adds `topology`, `addresses`, `components`, `bmc`, and `active_faults` to the summary.

Use the agreed input topology shape for `topology`. Address fields describe Mirage's configured addresses. They do not claim to list every alias added inside the guest. Use nullable `private_ipv4`, `private_ipv6`, `public_ipv4`, and `public_ipv6` fields inside `addresses`.

The `components` object contains arrays named `cpu`, `memory`, `disk`, `nic`, `psu`, `fan`, and `temperature`. Their entries match the corresponding component show results. The `active_faults` array contains fault summaries.

The `bmc` object contains `port`, `endpoints`, `username`, `certificate_path`, `state`, `availability`, `latency_ms`, and `last_error`. Endpoints use host IP addresses and IPv6 URL brackets where required. Do not return wildcard addresses as connection destinations.

BMC `state` is configured availability. Its effective `availability` can be unavailable because of power loss or a port binding error.

## Component resources

Named components expose `id`, `instance_id`, and `kind`. The human-readable `id` is the component selector. The opaque `instance_id` identifies that hardware instance. Disk resources also expose `slot` and `serial`.

Do not use a reused component name or slot as proof of hardware identity. Keep the existing protection against restoring an old disk's fault onto a replacement.

Include readonly inventory and counters alongside mutable fields. Fault snapshots contain mutable configuration, not readonly identity, counters, or guest process memory.

Use these names for mutable JSON fields:

| Kind | Fields |
| --- | --- |
| CPU | `health` |
| Memory | `state`, `error`, `error_rate_per_second`, `health` |
| Disk | `throughput_mib_per_second`, `iops`, `iops_accounting_size_bytes`, `read_error_percent`, `write_error_percent`, `latency_ms`, `predictive_failure`, `health` |
| NIC | `link`, `throughput_gbit_per_second`, `latency_ms`, `jitter_ms`, `loss_percent`, `rx_error_percent`, `tx_error_percent`, `flap_interval`, `health` |
| PSU | `state`, `input_power`, `input_voltage_v`, `output_voltage_v`, `voltage_jitter_v`, `health` |
| Fan | `state`, `rpm`, `health` |
| Temperature | `temperature_c`, `health` |
| Switch | `state` |
| BMC | `state`, `latency_ms` |

Represent `flap_interval` as an object with `minimum_ms` and `maximum_ms`. Equal positive bounds mean a fixed interval. Zero bounds mean disabled flapping.

## Fault resources

Fault summaries contain `id`, `context`, `server_id`, `server_name`, `preset`, `status`, `last_operation`, `created_at`, `updated_at`, `target_count`, and `last_error`. Server fields are null for context switch faults.

Fault show and create add `parameters` and `targets`. Parameters describe the requested preset inputs. Each target contains its actual chosen values, including random defaults.

| Fault status | Meaning |
| --- | --- |
| `applying` | Preset application is in progress. |
| `active` | Application completed and the record remains open. |
| `reverting` | Explicit restoration is in progress. |
| `reverted` | Restoration completed and the record is closed. |
| `cleared` | The record was closed without changing component state. |
| `failed` | Application or reversion failed, possibly after partial changes. |

`last_operation` is `create`, `revert`, or `clear`. It identifies which operation failed when status is failed.

Default fault listing includes applying, active, reverting, and failed records. Use `--all` to include reverted and cleared records. An open record does not prove its effects remain unchanged by later operations.

Each target contains `kind`, `component_id`, `instance_id`, `slot`, `status`, `before`, `applied`, `current`, and `last_error`. Slot is null for non-disk components. Before contains the saved mutable configuration. Applied contains the changes made. Current reports present configuration separately.

Target status is `pending`, `applying`, `applied`, `reverting`, `reverted`, `failed`, or `skipped`. A target never reached during failed application has no applied changes. Do not restore untouched targets during reversion.

Retry failed reversion against targets still requiring restoration. Do not restore targets already marked reverted again. Keep the original saved configuration for retries.

Clear closes the record and preserves target history without making component changes. Repeating clear on a closed record is a successful no-op. Repeating revert on a reverted record is a successful no-op. Revert on a cleared record returns `CONFLICT`.

## Action results

Return the updated component for attach, detach, replacement, and component set operations. Replacement returns the new hardware identity.

Power actions return `action`, `accepted`, and `server`. Server contains the current server summary. Graceful shutdown and reboot acceptance does not prove guest completion.

Delete returns `deleted: true` and a `resource` object identifying the removed resource. Include `type`, `id`, `name`, and `context` where applicable.

Install and uninstall return `installed` and `running` booleans. Errors follow the common error contract, including partial-operation details where applicable.

## Errors and timeouts

Use the accepted error envelope and codes in `cli.md`. Embedded `last_error` values use the inner error object without another outer error key.

For partial fault failure, include `details.fault_id` and `details.targets`. Return each target's result, including completed changes and errors.

For a client timeout after acceptance, include `details.accepted: true` and known resource identifiers. The daemon continues accepted work. Do not imply that a timeout cancelled the operation.

Keep passwords and user cloud-init content out of ordinary results and errors. Only the explicit BMC credentials command returns its password.

## Logs and event streams

Resource lists return arrays. Logs and events use JSON Lines, with one object per record, both with and without `--follow`.

Use `timestamp`, `context`, `server_id`, `server_name`, `source`, `level`, and `message` for log records. Use null for an inapplicable server.

Events contain `id`, `timestamp`, `context`, `type`, `resource`, and `data`. Resource identifies the affected resource. Use null for inapplicable context or resource fields.

Default logs and events to the last 100 retained records, ordered from older to newer. Support `--tail N` with a nonnegative count. With follow, emit that tail and then new records. Use `--tail 0 --follow` for new records only.

Keep the host-wide log budget independent of fault records and resource metadata. Pruning log history does not clear faults, reset counters, or remove saved restoration configuration.
