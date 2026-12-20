# Mirage decision log

This file records design decisions in discussion order. Entries D001 through D015 reconstruct the discussion through 2026-12-20. They describe the agreed design, not an implemented system.

Append future decisions to this file. Do not edit or delete earlier entries. To change a decision, append an entry that names the decision it replaces. An open question is not an approved requirement.

## D001: Design the complete system before implementation

Recorded: 2026-12-20.

Discuss the full requirements, CLI commands, features, and architecture together. Prepare the final design artifact after the discussion. Do not implement code during this work. Plan implementation phases later.

## D002: Use go-libvirt and qcow2

Recorded: 2026-12-20.

Use Go with `github.com/digitalocean/go-libvirt` to control libvirt. QEMU/KVM runs the simulated servers. Use normal qcow2 files for disks.

## D003: Manage one physical host

Recorded: 2026-12-20.

Mirage manages one physical bare-metal host. It creates multiple smaller simulated servers on that host. Multi-host management is outside the design. Do not add a host-management command group.

## D004: Provide the CLI and daemon in one binary

Recorded: 2026-12-20.

Use one binary named `mirage`. Run the daemon with `mirage daemon`. Other `mirage` commands call the daemon.

## D005: Use a local Unix socket only

Recorded: 2026-12-20.

The CLI connects to the daemon through a local Unix socket. For remote use, users SSH into the physical host and run the CLI there. Do not add a remote Mirage API.

## D006: Scope resources to contexts and delete them together

Recorded: 2026-12-20.

Contexts group simulated servers and their resources. Deleting a context deletes all resources owned by it. This includes its servers, disks, networks, faults, and any context-owned snapshots if snapshots are included in the final design. Do not retain context-owned disks by default.

## D007: Use automated cloud-image installation

Recorded: 2026-12-20.

Create servers automatically from official Ubuntu cloud images. Accept Ubuntu `24.04` and `26.04` as OS selections. Download the official image when needed. Do not add a separate image cache system. ISO installation and PXE boot are outside the design.

The exact download and image reuse rules remain open. A shared base-image library was an earlier proposal, not an approved requirement.

## D008: Keep provisioning managed and leave application setup outside Mirage

Recorded: 2026-12-20.

Server creation accepts cloud-init input. Support hostname and SSH public keys. Keep the provisioning interface managed. The application layer handles SSH, software installation, and workload setup. The exact cloud-init input format remains open.

## D009: Provide one logical L2 network per context

Recorded: 2026-12-20.

All simulated servers in a context connect to its one logical L2 network. Multiple simulated switches may form that network. Switch topology remains open.

## D010: Initially allow explicit or automatic private addresses

Recorded: 2026-12-20. Replaced by D012.

The initial requirement allowed private IPv4 and IPv6 addresses during server creation. If omitted, Mirage would select the next unused address for each family.

## D011: Support multiple NICs and per-NIC throughput limits

Recorded: 2026-12-20.

Each simulated server can have multiple NICs. Mirage supports a throughput limit for each NIC. Two NICs are the agreed default. Limit defaults, traffic directions, and update rules remain open.

## D012: Let the application own guest networking

Recorded: 2026-12-20. Replaces D010 and the earlier proposal for automatic guest bond configuration.

Mirage does not allocate private guest IPv4 or IPv6 addresses. The application configures guest addresses, routes, and bonds through cloud-init or its own setup. Mirage provides NICs and network connectivity. A guest can claim an address from the prefixes available on its L2 network without registering that address with Mirage.

## D013: Use public address blocks routed to the physical host

Recorded: 2026-12-20.

Assume public IPv4 and IPv6 blocks are routed to the physical host. Mirage provides a path from those blocks to the context L2 network. Guests answer ARP for IPv4 and NDP for IPv6 within that network.

Prefix ownership between contexts, gateways, and host routing rules remain open. VXLAN and a connected pair of simulated switches were suggested. Neither implementation choice is settled.

## D014: Support aggregate bandwidth with LACP

Recorded: 2026-12-20.

Design for guest bonding with `802.3ad` LACP and the `layer3+4` transmit hash policy. The application configures the guest bond. Mirage provides compatible switch ports and per-NIC throughput limits.

Two NICs limited to 25 Gbit/s each can provide up to 50 Gbit/s across multiple connections. A single connection uses one bond member. Physical host capacity can reduce achieved throughput. This is a design target, not a measured result.

One logical switch versus a pair with stacking or MLAG behaviour remains open. A simple connection between two switches does not make them one LACP peer.

## D015: Maintain this local log as append-only

Recorded: 2026-12-20.

Keep the design decisions in the local file `decision.md`. Include the decisions from the start of this discussion. Append future decisions as they are agreed. Keep proposals and unresolved questions distinct from decisions.

## D016: Confirm LACP and layer3+4 hashing

Recorded: 2026-12-20. Confirms D014.

The user explicitly approved `802.3ad` LACP with `layer3+4` hashing so both NICs can carry traffic. The switch topology remains open.

## D017: Require whole-switch failure simulation

Recorded: 2026-12-20. Resolves the switch-failure requirement left open in D014 and D016.

Support failure of an entire simulated switch, in addition to individual NIC and link failures. The network design must provide two simulated switches with separate failure targets. A server must be able to connect its bond members across the pair.

Preserve the agreed LACP requirement across the switch pair. The mechanism that makes the pair one LACP peer remains open. A pair of ordinary connected bridges is not sufficient. Both switches remain on the same physical Mirage host.

The exact switch-failure behaviours and guest network configuration ownership remain open.

## D018: Generate the initial guest network configuration

Recorded: 2026-12-20. Replaces the initial guest network configuration ownership in D012 and resolves that question in D017.

Mirage generates a basic guest network configuration through cloud-init. Configure the NICs and `bond0` with `802.3ad` LACP and `layer3+4` hashing. Configure private IPv4 and IPv6 addresses. Accept optional public IPv4 and IPv6 addresses during server creation and include them in the guest network configuration.

The application can change guest networking after creation. It remains responsible for workload setup and floating-IP movement. Initial address configuration does not restrict later address ownership on the context L2 network.

Private address defaults and allocation rules remain open. D010 is not automatically restored by this decision. Public address allocation is not approved. The public address input format, prefixes, gateways, and routes remain open.

## D019: Route supplied public blocks into context networks

Recorded: 2026-12-20. Confirms the upstream routing assumption in D013.

Assume public IPv4 and IPv6 address blocks are already routed to the physical host. Mirage must provide routing between those blocks and the context L2 network. Passing a public address during server creation mainly configures the guest through cloud-init. Guest configuration alone does not provide the host routing path.

The mapping of public blocks to contexts remains open. Do not assume that the same public prefix can be routed into multiple isolated contexts without an explicit routing design.

## D020: Connect each server across the switch pair

Recorded: 2026-12-20. Refines D017.

Connect one server NIC to each simulated switch. Interconnect the switches. Support whole-switch and individual NIC failures. The LACP peer implementation remains open. Wiring for servers with more than two NICs remains open.

## D021: Default the context private IPv4 subnet

Recorded: 2026-12-20.

Use `10.1.0.0/16` as the default context private IPv4 subnet. Allow an override during context creation. IPv6 defaults and the handling of overlapping private subnets across contexts remain open.

## D022: Enable nested KVM and resize while powered off

Recorded: 2026-12-20.

Require nested KVM support for simulated servers. CPU and RAM resizing requires the server to be powered off. CPU socket topology was requested for discussion. Its exact input options remain open.

## D023: Require explicit disks

Recorded: 2026-12-20.

Require callers to specify all disks during server creation. Do not silently add a default boot disk or data disks. Disk flags, boot disk selection, and replacement semantics remain open.

## D024: Include the full discussed power lifecycle

Recorded: 2026-12-20.

Include start, graceful shutdown, hard power-off, reset, and boot-after-host-restart policy in the design. The default restart policy and command names remain open.

## D025: Provide a fake BMC

Recorded: 2026-12-20.

Provide a fake BMC for simulated servers. The protocol, supported operations, endpoint layout, and credentials remain open. Redfish is the current proposal from the handover.

## D026: Omit snapshots

Recorded: 2026-12-20.

Do not include snapshots in the current design. Keep reproducibility simple. Other reproducibility features are not approved by this decision.

## D027: Store minimal state in folders and JSON

Recorded: 2026-12-20.

Keep the daemon as stateless as possible. Use folders and JSON files for required persistent metadata. Do not add a central database. The state layout and restart recovery rules remain open.

Fault types, durations, clearing rules, and the CLI contract remain proposals until agreed.

## D028: Exclude CPU and RAM hotplug and support disk hot-swap

Recorded: 2026-12-20. Confirms D022.

Do not support CPU or RAM hotplug. Require a powered-off server for CPU and RAM changes. Support disk hot-swap for simulated servers. The disk controller and attachment rules must support that requirement.

## D029: Support initial software RAID setup

Recorded: 2026-12-20.

Provide a way to configure guest software RAID across multiple disks. RAID levels, member selection, formatting, mount points, and boot-disk RAID remain open. Initial cloud-init configuration with Linux software RAID is the current proposal.

## D030: Exclude inter-switch failure testing

Recorded: 2026-12-20. Narrows D020.

Inter-switch connection failure is outside the current design. Keep whole-switch and individual NIC failure simulation.

The proposed implementation is one Open vSwitch bridge per context, with a switch-side LACP bond for each server. Model switch A and switch B as named connection groups. A switch outage disables every connection assigned to that group.

This model simulates switch-outage effects on servers. It does not provide two independent switch control planes or MLAG peer-link behaviour. It replaces the need for an actual inter-switch link if this implementation is selected.

Open vSwitch remains a proposed dependency. It uses its own local OVSDB. Mirage metadata remains folders and JSON under D027.

## D031: Include boot and root disks in software RAID support

Recorded: 2026-12-20. Resolves the boot-disk scope question in D029.

Software RAID support must cover OS boot and root storage as well as data storage. Boot redundancy must include bootloader installation on the intended boot disks. Root RAID alone does not provide bootloader redundancy.

The exact supported combinations of RAID level, firmware, and boot layout remain open. Initial guest cloud-init alone is not the selected mechanism for creating the root RAID layout. Disk preparation before the first normal OS boot must be designed.

## D032: Evaluate Scaleway partitioning-schema compatibility

Recorded: 2026-12-20.

The user requested Scaleway's partition schema as the reference for Mirage storage configuration. The proposed reference is the Elastic Metal `partitioning_schema` model, with `disks`, `raids`, and `filesystems`. It describes partition numbers, labels, byte sizes, RAID members, formats, and mount points.

Exact compatibility and the supported subset remain open. Do not assume that ZFS, LVM, or all Scaleway layouts are supported. Do not silently ignore unsupported fields.

References:

- https://www.scaleway.com/en/docs/elastic-metal/how-to/configure-disk-partitions/
- https://www.scaleway.com/en/developers/cli/baremetal
- https://canonical-subiquity.readthedocs-hosted.com/en/latest/howto/configure-storage.html

## D033: Include hardware errors, warnings, and PSU failures

Recorded: 2026-12-20.

Include RAM faults, memory correction errors, NIC I/O errors, PSU failures, and other hardware warning or failure conditions in the requirements. Interpret memory correction errors as ECC-related errors, subject to confirmation. Exact error types and guest-visible effects remain open.

The proposed fault model distinguishes guest-visible effects from simulated BMC health, counters, and events. A reported error must not be described as guest hardware error injection unless the guest receives that error. Packet loss alone must not be described as a guest NIC I/O error.

The proposed memory cases are correctable ECC errors, repeated errors that cross a warning threshold, and uncorrectable errors. Guest-visible implementation support remains to be verified for the selected CPU, machine type, and guest OS.

The proposed PSU model includes redundant supplies. Failure of one supply reports lost redundancy while the server keeps running if sufficient power remains. Loss of all required supplies causes a simulated power cut. PSU count and capacity rules remain open.

Additional proposed warnings include fan failure, high temperature, disk predictive failure, and degraded redundancy. Sensor values, health severity, event history, clearing rules, and any resulting power or performance effects remain open.

## D034: Model individual DIMMs and fail multiple sticks

Recorded: 2026-12-20. Refines D033.

Expose a DIMM layout with individual stick identities and capacities. Support failure of N memory sticks. The targeting syntax and selection rules remain open.

Guest-visible effects of a failed stick remain open. Distinguish Redfish health reporting, usable capacity on the next boot, and live memory-error injection. This requirement does not add CPU or RAM hotplug to D028.

## D035: Use Redfish only for the fake BMC

Recorded: 2026-12-20. Resolves the protocol question in D025.

Use Redfish for the fake BMC. Do not include IPMI in the current design. The supported Redfish resources, actions, access path, and credentials remain open.

## D036: Leave RAID recovery to guest software and the application

Recorded: 2026-12-20. Refines D028 and D029.

Support disk hot-swap like physical disk replacement. Attach replacement disks as blank devices with new hardware identities. Guest software or the application handles partitioning, RAID membership, rebuild, and repair.

Mirage provides the initial storage setup but does not automatically repair guest RAID after disk replacement. Exact slot reuse and attachment semantics remain open.

## D037: Require live memory failure effects on affected workloads

Recorded: 2026-12-20. Refines D033 and D034.

A simulated DIMM failure must support live effects on workloads using the affected memory. Redfish health changes and reduced capacity on the next boot alone do not satisfy this requirement.

The design must relate the selected simulated DIMM to affected guest memory and provide an appropriate guest-visible error. Do not replace this behaviour with a generic process kill or a smaller configured RAM size.

The guest OS decides how to handle the injected error. Depending on the affected page and recovery policy, it can retire memory, signal affected processes, or panic. Do not promise that every DIMM failure cleanly removes the entire stick from live usable memory or kills only one application.

CPU and RAM hotplug remain excluded. Runtime memory failure is a separate fault operation. Exact DIMM memory mapping, injection mechanism, supported error classes, and recovery semantics remain open.

Reference: https://docs.kernel.org/mm/hwpoison.html

## D038: Support configurable NUMA and DIMM locality

Recorded: 2026-12-20. Extends D022 and D034.

Support multiple simulated CPU sockets and NUMA nodes. Assign CPU resources and individual DIMMs to nodes. Allow an uneven DIMM distribution across sockets.

The requested example has two CPU sockets and five DIMMs. The first two DIMMs are local to the first socket. The next three DIMMs are local to the second socket. DIMM capacities remain explicit inputs.

Expose the CPU and memory locality to the guest. Preserve DIMM identities and their node assignments for inventory and fault targeting. CPU and RAM topology changes still require the server to be powered off.

NUMA locality and memory-channel topology are different. Exact channel inventory fields and channel-failure support remain open. This decision does not promise physical memory-channel bandwidth, latency, or interleaving emulation.

Guest NUMA topology and physical host CPU or memory placement are separate. Host placement policy, guest distance defaults, and the exact topology input format remain open. Live per-DIMM error injection remains subject to the backend work identified in D037.

Reference: https://www.qemu.org/docs/master/system/qemu-manpage.html

## D039: Expose each fake BMC on a separate physical-host port

Recorded: 2026-12-20. Refines D025 and D035.

The application that calls Redfish runs on the physical Mirage host. Expose each simulated server's fake BMC on a distinct port of that host. The application calls Redfish through `host_ip:port`.

Ports must be unique across contexts on the physical host. Port allocation, bind address configuration, HTTP or HTTPS, and credentials remain open. Whether each endpoint uses a separate process is an implementation detail that remains open.

This decision applies to fake BMC endpoints. Mirage CLI commands still connect to the daemon through the local Unix socket under D005.

## D040: Keep faults active until cleared or their duration expires

Recorded: 2026-12-20.

Faults remain active until explicitly cleared. An optional duration clears a fault automatically when it expires. Clearing removes the imposed hardware condition. Guest software and the application remain responsible for recovery.

The proposed manual interface returns an ID from fault injection and accepts it through `mirage fault clear <fault-id>`. The detailed clearing behaviour for each fault type remains to be agreed.

## D041: Keep power actions outside fault injection

Recorded: 2026-12-20. Refines D024.

Keep immediate power-off, hard reset, and power-cycle as server actions or Redfish actions. Do not expose these operations as injected faults with fault IDs, durations, or clearing operations. A power cut caused by a persistent hardware fault remains an effect of that fault.

The proposed hardware fault catalogue remains part of the design discussion. Exact backend support and parameters still require definition.

## D042: Include PSU voltage faults

Recorded: 2026-12-20. Extends D033.

Support simulation of PSU voltage problems. The proposed cases are undervoltage, overvoltage, and unstable voltage. Report the selected supply's simulated voltage readings, warning or critical health, and events through Redfish.

Input versus output voltage, nominal values, thresholds, and any resulting supply failure remain open. A voltage warning alone must not automatically mean complete server power loss. Define operational effects according to supply health and available redundancy.

## D043: Preserve faults across restarts and recover daemon state

Recorded: 2026-12-20. Extends D027 and D040.

Active faults survive guest reboots, Mirage daemon restarts, and physical host reboots. A restart does not repair failed simulated hardware. Faults end only through their defined clearing or repair operation, or the agreed timer expiry.

The Mirage daemon recovers its state from persistent metadata and observed resources. Reconnect to running simulated servers without restarting them. After a physical host reboot, restore active fault conditions before starting affected servers. The server autostart policy remains separate and open.

Persist each timed fault's original expiry. Do not restart its duration after recovery. If a fault expired while the daemon or host was down, reconcile the expired condition during recovery. Exact recovery ordering and failure reporting remain to be designed.

## D044: Restore the last server power state after host reboot

Recorded: 2026-12-20. Resolves the autostart policy in D024 and D043.

After a physical host reboot, restore each simulated server's previous power state. Previously running servers start again. Intentionally powered-off servers remain off. Active faults that prevent power-on still block startup.

Restore or reconcile fault conditions before applying this power policy. Exact tracking of power state during physical host shutdown remains an implementation detail to design.

## D045: Do not wait for guest readiness during server creation

Recorded: 2026-12-20.

Do not wait for cloud-init completion, SSH availability, or ping success during `server create`. The application checks guest readiness through SSH, ping, or its own checks.

Mirage still prepares the required disks and OS boot configuration and starts the simulated server. A running VM does not imply that cloud-init, networking, or application setup has finished. The exact server status names remain open.

## D046: Define server status separately from hardware health

Recorded: 2026-12-20. Resolves the status names in D045.

Use these server status values:

| Status | Meaning |
| --- | --- |
| `creating` | Preparing disks, OS, and virtual hardware |
| `running` | VM execution is running, without a guest readiness guarantee |
| `stopped` | Powered off |
| `paused` | VM execution is suspended |
| `deleting` | Removing the server and its owned resources |
| `failed` | Creation failed and partial resources may remain |
| `unknown` | Mirage cannot determine the runtime state |

Report hardware health separately as `ok`, `warning`, `critical`, or `unknown`. A running server can have warning or critical health. A failed CLI operation returns an error but does not automatically change server status to `failed`.

The application remains responsible for guest readiness checks. Exact failed-creation cleanup and retry rules remain open.

## D047: Allocate omitted private addresses and retain assignments

Recorded: 2026-12-20. Resolves the allocation question in D018.

Accept explicit private IPv4 and IPv6 addresses. If an address is omitted, select the next unused address from that context's subnet for the address family. Reserve gateway addresses. Keep assignments stable across restarts. Release assignments when the server is deleted.

Public guest addresses remain explicitly supplied. This decision concerns Mirage's initial address assignments. It does not restrict the application's later address changes or floating-IP movement.

## D048: Default context private IPv6 prefixes to /48

Recorded: 2026-12-20. Resolves the IPv6 default size in D021.

Generate a private IPv6 prefix for each context. Use `/48` as the default prefix size instead of the proposed `/64`. Allow an explicit private IPv6 subnet during context creation. Persist the selected prefix with the context.

Reserve the gateway address and allocate omitted private IPv6 addresses under D047. Exact prefix generation, interface prefix configuration, and overlap handling remain open.

## D049: Select unused default subnets and reject context overlap

Recorded: 2026-12-20. Refines D021 and D048.

The first context defaults to private IPv4 subnet `10.1.0.0/16`. Later contexts select the next unused private `/16`. Keep automatically selected ranges within private IPv4 address space. Generate distinct private IPv6 prefixes for contexts under D048.

Reject explicit subnets that overlap another context's subnets. This keeps physical host routing simple. Persist the selected subnets with the context.

## D050: Allow multiple public prefixes per context

Recorded: 2026-12-20. Refines D013 and D019.

A context can receive multiple public IPv4 prefixes and multiple public IPv6 prefixes. Support small routed public subnets. Do not require one contiguous public block per address family.

Provide routing from all supplied prefixes to the context L2 network. Public guest addresses remain explicitly supplied under D047. Exact CLI flag names, prefix validation, gateway reservations, and later prefix updates remain open.

## D051: NAT private outbound traffic and route public traffic unchanged

Recorded: 2026-12-20.

Provide outbound internet access for servers using private addresses through NAT on the physical host. Traffic using assigned public addresses keeps its public source address and uses the routed public path.

Apply translation according to the source address. Do not apply private-source NAT rules to public-source traffic. Exact IPv4 and IPv6 egress configuration remains to be designed.

## D052: Allow CPU overcommit and enforce a RAM budget

Recorded: 2026-12-20.

Allow the total virtual CPU count to exceed the physical host CPU count. Do not overcommit RAM by default. Keep a configurable RAM reserve for the physical host.

Reject a simulated server start if its RAM exceeds the remaining RAM budget. Account for running servers when calculating the budget. Exact memory overhead accounting and reserve defaults remain open.

## D053: Use sparse qcow2 files without disk-capacity overcommit

Recorded: 2026-12-20.

Keep qcow2 files sparse. Reserve each managed disk's full advertised capacity in Mirage's storage budget, even when its file uses less physical space. Do not allow disk-capacity overcommit.

Keep a configurable storage reserve for the physical host. Reject new disk allocations when the remaining budget is insufficient. Four 200 GiB disks reserve 800 GiB in the budget.

This reservation is accounting, not physical file preallocation. Exact overhead accounting, reserve defaults, and handling of storage consumed outside Mirage remain open.

## D054: Retain failed creation resources for inspection

Recorded: 2026-12-20. Resolves failed-creation cleanup in D046.

Report failed server creation with status `failed` and the error. Keep partial disks, configuration, and provisioning logs for inspection. Do not retry automatically.

Retained disks continue to count against the storage budget. Use `mirage server delete` to remove the partial resources. Exact retry and duplicate-name behaviour remain open.

## D055: Let Mirage assign and own BMC ports

Recorded: 2026-12-20. Refines D039.

Mirage automatically assigns each fake BMC an unused port. Callers cannot pass an explicit BMC port during server creation. Do not add a `--bmc-port` option.

Keep the assigned port stable across restarts and unique across contexts. Release it when the simulated server is deleted. Include the endpoint in `server show` and JSON output. Port range configuration and allocation recovery details remain open.

## D056: Generate persistent Redfish credentials per server

Recorded: 2026-12-20. Resolves credential ownership in D025 and D035.

Mirage generates Redfish credentials for each simulated server. Keep those credentials stable across restarts. Provide a CLI command that lets the application retrieve them.

Exact credential format, retrieval command, storage permissions, and credential rotation remain open.

## D057: Use operator as the Redfish username

Recorded: 2026-12-20. Refines D056.

Use the fixed Redfish username `operator` for every simulated server. Mirage generates the per-server password. Keep the password stable across restarts and retrievable through the agreed CLI interface.

## D058: Generate server names and validate explicit names

Recorded: 2026-12-20. Resolves duplicate-name behaviour in D054.

Server names are unique within a context. The same name can be used in different contexts. Creating a server with an existing name returns an error. Delete a failed server before recreating its name.

When no name is supplied, generate `metal-` followed by ten random lowercase alphanumeric characters. Check uniqueness within the context and generate another name on collision.

Allow an explicit name through `--name`. Explicit names must be nonempty and contain only lowercase letters `a-z`, digits `0-9`, and hyphens `-`. Reject uppercase letters, spaces, underscores, and other characters. Do not silently change invalid names.

Maximum name length and leading or trailing hyphen rules remain open.

## D059: Use the server name as its guest hostname

Recorded: 2026-12-20. Refines hostname input in D008.

Use the server name as the initial guest hostname in generated cloud-init configuration. Do not expose a separate hostname input or `--hostname` option. Generated names under D058 also become the guest hostname.

## D060: Restrict server names to hostname-safe labels

Recorded: 2026-12-20. Resolves the remaining name validation rules in D058.

Server names must contain 1 to 63 characters. The first and last characters must be lowercase letters or digits. Hyphens are allowed between those characters. Keep the lowercase alphanumeric and hyphen character rules from D058.

## D061: Provision root login and require a root password

Recorded: 2026-12-20. Resolves the guest login account proposal.

Use `root` as the guest login account. Do not provision an `ubuntu` login account. Require `--root-password` during server creation and set the supplied guest root password. Reject creation when the required password is missing.

Install supplied SSH public keys for root. Redfish continues to use its separate `operator` account under D057. Guest SSH password authentication and whether SSH keys are mandatory remain open.

## D062: Accept optional SSH keys through cloud-init

Recorded: 2026-12-20. Refines D008 and D061.

Keep `--root-password` mandatory. SSH keys are optional and can be supplied through cloud-init. Do not require SSH keys during creation. A separate SSH-key CLI option is not required by this design.

The user asked to leave further SSH-key handling out of this discussion. This decision does not select a separate SSH password-authentication policy.

## D063: Accept cloud-init from a file or base64 content

Recorded: 2026-12-20. Refines D008 and D062.

Accept optional user-data through `--cloud-init`. Its value can be a file path or `base64:<content>`. Decode the latter as base64 user-data. Both forms provide the same cloud-init input.

Mirage supplies the managed hostname, mandatory root password, and basic network configuration. User-data can provide SSH keys and additional setup. Exact merge and conflict rules remain open.

## D064: Leave cloud-init conflicts to the user

Recorded: 2026-12-20. Resolves the conflict-checking proposal in D063.

Do not inspect user-data for conflicts with Mirage's generated hostname, root password, or network configuration. Do not reject user-data on that basis. The user is responsible for avoiding conflicting or broken guest configuration.

This decision does not remove required CLI arguments or file reading and base64 decoding errors. The exact composition of generated configuration and user-data remains an implementation detail to document.

## D065: Use UEFI boot only

Recorded: 2026-12-20. Refines D031.

Use UEFI firmware for simulated servers. Do not include legacy BIOS in the current design. Install bootloaders on every boot disk selected by the partition schema.

## D066: Use virtio-SCSI for disks

Recorded: 2026-12-20. Refines D028 and D036.

Use virtio-SCSI as the controller model for all simulated disks. Support multiple disks and disk hot-swap. Give each disk a stable serial number and attachment slot. The guest sees SCSI disks.

## D067: Configure per-disk performance limits and block sizes

Recorded: 2026-12-20. Extends D023 and D066.

Allow throughput and IOPS limits for each simulated disk. Support block-size configuration and provide defaults when callers omit these tuning options. Exact values and CLI syntax remain open.

The proposed block-size fields distinguish the logical sector size, physical sector size, and any reference size used for IOPS accounting. Guest workloads still choose their own I/O request sizes. Do not treat these three settings as interchangeable.

Performance limits cap available service. They do not guarantee that physical host storage can reach the configured throughput or IOPS. Baseline disk limits and temporary performance faults must remain distinguishable.

References:

- https://libvirt.org/formatdomain.html#hard-drives-floppy-disks-cdroms
- https://www.qemu.org/docs/master/system/qemu-manpage.html

## D068: Set default disk throughput, IOPS, and sector sizes

Recorded: 2026-12-20. Resolves default values in D067.

Default each disk to a combined read and write throughput limit of 500 MiB/s and a combined IOPS limit of 20,000 operations per second. Default the logical sector size to 512 bytes and the physical sector size to 4 KiB.

Allow per-disk overrides. Enforce throughput and IOPS limits together. These defaults describe simulated limits, not measured or guaranteed physical host performance.

## D069: Expose optional IOPS accounting size

Recorded: 2026-12-20. Refines D067.

Allow an optional per-disk IOPS accounting size. By default, count each I/O request as one operation regardless of its size. When a reference size is supplied, count larger requests proportionally to that size. Requests smaller than the reference size still count as one operation.

For example, an 8 KiB request counts as two operations with a 4 KiB reference size. Keep this setting separate from logical and physical sector sizes. The guest workload still chooses its I/O request sizes.

## D070: Use virtio-net with stable NIC identities and bond0

Recorded: 2026-12-20. Refines D011, D018, and D020.

Use virtio-net for simulated NICs. Name the guest interfaces `nic0`, `nic1`, and so on. Keep their MAC addresses stable across restarts.

Connect `nic0` to switch A and `nic1` to switch B. Configure their guest LACP bond as `bond0` through generated cloud-init. Keep the `802.3ad` and `layer3+4` settings from D016. Wiring for additional NICs remains open.

## D071: Alternate extra NICs between switches

Recorded: 2026-12-20. Resolves additional NIC wiring in D020 and D070.

Connect even-numbered NICs to switch A and odd-numbered NICs to switch B. For example, `nic0` and `nic2` connect to switch A, while `nic1` and `nic3` connect to switch B.

All these NICs join `bond0`. Keep two NICs as the default. Allow per-NIC throughput limits under D011.

## D072: Default each NIC to 25 Gbit/s in each direction

Recorded: 2026-12-20. Resolves default NIC throughput in D011.

Default each NIC to a throughput limit of 25 Gbit/s in each direction. Allow a per-NIC override. Treat receive and transmit limits separately.

Two default NICs can carry up to 50 Gbit/s across multiple connections, subject to physical host capacity. The configured limits do not guarantee achieved throughput.

## D073: Require CPU and RAM inputs and use numeric MiB values

Recorded: 2026-12-20. Refines D022 and D038.

Require CPU count and RAM size during server creation through `--cpus` and `--memory`. Memory values are numeric MiB amounts without a unit suffix. For example, `--memory 32768` specifies 32 GiB of RAM.

Use one socket, one NUMA node, and one DIMM as the simple default topology. Allow explicit topology configuration for multiple sockets, NUMA nodes, and DIMMs. Exact topology input remains open.

Apply the numeric MiB convention to RAM capacities. Storage partition sizes in the Scaleway reference schema retain their specified byte units.

## D074: Use numeric GiB for RAM capacities

Recorded: 2026-12-20. Replaces the RAM unit choice in D073.

Memory values are numeric GiB amounts without a unit suffix. For example, `--memory 32` specifies 32 GiB of RAM. Use GiB consistently for RAM capacities, including DIMM capacities in topology configuration.

Keep the required CPU and RAM inputs and simple default topology from D073. Storage partition sizes in the Scaleway reference schema retain their specified byte units.

## D075: Accept advanced topology from JSON or base64

Recorded: 2026-12-20. Refines D038 and D073.

Accept optional advanced CPU, NUMA, and DIMM configuration through `--topology`. Its value can be a JSON file path or `base64:<content>` containing encoded JSON.

The topology describes sockets, cores, threads, NUMA nodes, and DIMM placement. Its CPU and RAM totals must match the required `--cpus` and `--memory` values. Use numeric GiB for DIMM capacities under D074. Exact JSON field names remain to be agreed.

## D076: Adopt the topology fields and validate managed inputs

Recorded: 2026-12-20. Resolves the topology field names in D075.

Use the approved topology structure:

- `cpu`: `sockets`, `cores_per_socket`, and `threads_per_core`.
- `numa_nodes`: entries with `id` and a `cpus` array of guest virtual CPU IDs.
- `dimms`: entries with `id`, `numa_node`, and numeric GiB `size`.

Validate the following before creating virtual hardware or allocating disk files:

- Input files, base64 data, JSON structure, required fields, field types, and unknown topology fields.
- Positive CPU topology counts whose product equals `--cpus`.
- Unique NUMA node IDs and valid CPU assignments. Assign each guest CPU exactly once. Reject missing, repeated, or out-of-range CPU IDs.
- Unique DIMM IDs, positive capacities, and references to existing NUMA nodes. The DIMM capacity sum must equal `--memory`.
- Hardware topology and memory alignment constraints required by the selected libvirt and QEMU backend.
- Other Mirage-managed inputs, including names, disk definitions, partition schemas, addresses, limits, and required root password.

Check applicable host capabilities and resource budgets before the relevant operation. The daemon must enforce validation, including reservations under concurrent requests. Invalid input must not create partial simulated servers. Runtime failures can still leave resources under D054.

Return errors that identify the invalid field and the reason. Preserve D064: do not add semantic checks for conflicts inside user-supplied cloud-init.

## D077: Accept partition schemas from JSON or base64

Recorded: 2026-12-20. Refines D032.

Accept the storage partition schema through `--partitioning-schema`. Its value can be a JSON file path or `base64:<content>` containing encoded JSON. Both forms use the agreed Scaleway-style partition schema and receive the same validation.

Exact supported storage features and the default layout when this option is omitted remain open.

## D078: Provide minimal storage setup and leave LVM and ZFS to the application

Recorded: 2026-12-20. Refines D029, D032, and D077.

Treat Mirage as a bare-metal provider that supplies a machine with minimal initial setup. LVM and ZFS configuration belongs to the application. Do not add initial LVM volume or ZFS pool creation to Mirage.

Allow the partition schema to request raw, unformatted partitions for later application use. Create the requested partition without adding a filesystem, mount point, RAID membership, LVM metadata, or ZFS metadata unless the applicable supported configuration explicitly requests it.

Use Mirage's initial OS and Linux software RAID provisioning only as requested by the supported layout. Do not automatically consume raw partitions for additional storage setup. Guest software and the application remain responsible for later configuration and recovery.

## D079: Default to a single OS disk and declare raw partitions in the schema

Recorded: 2026-12-20. Resolves the omitted-schema default in D077.

When no partition schema is supplied, use the first declared disk for EFI and root without RAID. Leave all remaining disks blank.

For a custom layout, declare raw partitions in `disks[].partitions`. Omit their entries from `filesystems` and from `raids[].devices`. Do not format or mount those partitions. Their partition labels alone do not request filesystem creation.

Exact default EFI and root sizes remain open. Custom partition sizes continue to use the Scaleway schema's byte units.

## D080: Finalize the original Scaleway-style partition schema

Recorded: 2026-12-20. Finalizes D032 and D077 through D079.

Keep the original explicit schema. The proposed `os` and `data` abstraction was rejected and is not part of the design. Do not add custom volume names or automatic layout expansion to replace explicit partitions, RAID members, and filesystems.

The value supplied through `--partitioning-schema` is the schema object itself, with these sections:

| Section | Fields |
| --- | --- |
| `disks[]` | `device`, `partitions` |
| `disks[].partitions[]` | `label`, `number`, `size`, `use_all_available_space` |
| `raids[]` | `name`, `level`, `devices` |
| `filesystems[]` | `device`, `format`, `mountpoint` |

Keep partition sizes in bytes. A partition requests a positive explicit size or the remaining usable space through `use_all_available_space`. A remaining-space partition must be last on that disk. Account for partition-table space, alignment, and RAID metadata where applicable.

Use GPT with the agreed UEFI boot model. The initial supported storage scope is Linux software RAID levels 0, 1, 5, 6, and 10, plus ext4, xfs, fat32, and swap. Validate supported boot and RAID combinations. LVM and ZFS setup remain outside Mirage under D078.

The schema describes physical disk partitions, RAID devices built from declared devices or partitions, and filesystems on direct partitions or RAID devices. It does not add partitioning of an MD array or a general nested storage graph.

Preserve raw storage explicitly. A partition with no filesystem entry and no RAID membership remains unformatted and unmounted. A `data` label alone does not format a partition. A declared disk left outside the custom layout stays blank. No extra raw flag is required.

Validate disk references against the server's declared disk inventory. Resolve installation device paths to the corresponding stable disk identities. Validate unique partition numbers, capacity, member references, RAID constraints, and filesystem targets. Reject using a device both as a RAID member and as a directly formatted filesystem. Reject overlapping whole-disk and partition use. Require a valid root filesystem and the necessary EFI boot layout.

EFI partitions remain outside MD RAID. Install boot support on the selected physical boot disks. Mounting a second EFI partition at `/boot/efi-backup` was an example, not a required schema convention or proof of boot redundancy. Provisioning must handle missing boot disks and EFI mounts and verify boot from each intended surviving boot disk.

Partitioning and RAID provisioning run only during initial server creation. Do not replay the schema onto replacement disks. Keep blank replacement and application-owned recovery under D036.

This check confirmed the schema structure against Scaleway documentation and reviewed the design rules. It did not validate an implemented Mirage provisioner or run guest boot and RAID recovery tests. Default generated EFI and root sizes remain a separate open detail.

References:

- https://www.scaleway.com/en/docs/elastic-metal/how-to/configure-disk-partitions/
- https://www.scaleway.com/en/developers/cli/baremetal
- https://canonical-subiquity.readthedocs-hosted.com/en/latest/howto/configure-storage.html

## D081: Declare disks through repeatable disk options

Recorded: 2026-12-20. Resolves disk input syntax in D023 and D067.

Accept a repeatable `--disk` option containing comma-separated fields. Require `size` for every disk. Other tuning fields use the agreed defaults. For example, `--disk size=200` and `--disk size=200,throughput=250,iops=10000` declare two disks.

Use these units:

| Field | Unit |
| --- | --- |
| `size` | GiB |
| `throughput` | MiB/s |
| `iops` | Operations per second |
| `logical-block-size` | Bytes |
| `physical-block-size` | Bytes |
| `iops-accounting-size` | Bytes |

Map the initial declaration order to partition-schema disk paths: first `/dev/sda`, then `/dev/sdb`, and so on. Retain stable serial and slot mappings for later operations. Do not require custom disk names. This installation mapping does not promise that guest Linux device names stay unchanged after hot-swap.

## D082: Restrict OS selection to two Ubuntu identifiers

Recorded: 2026-12-20. Refines D007.

Accept only `ubuntu:24.04` and `ubuntu:26.04` through `--os`. Default to `ubuntu:24.04`. Reject other OS identifiers. Use official Ubuntu image sources under D007.

## D083: Use the latest available guest kernel at creation

Recorded: 2026-12-20.

Use the latest available kernel for the selected Ubuntu release when provisioning a new simulated server. Do not fix a kernel version in the design.

Ubuntu provides standard and Hardware Enablement kernel tracks. The exact latest-kernel selection policy remains to be agreed. Preferring the latest supported HWE kernel when available is the current proposal.

Reference: https://ubuntu.com/kernel/lifecycle

## D084: Prefer the latest supported HWE kernel

Recorded: 2026-12-20. Resolves kernel selection in D083.

At server creation, select the newest supported Ubuntu HWE kernel available for the chosen release. If no supported HWE kernel is available, use the release's current standard kernel.

## D085: Allow an optional kernel version override

Recorded: 2026-12-20. Extends D083 and D084.

Accept optional `--kernel-version` during server creation. When omitted, use the default selection rule in D084. When supplied, provision the requested kernel version.

Validate that the requested version is available and compatible with the selected Ubuntu release. Return an error if it cannot be provisioned. Do not silently substitute another kernel. Exact version string syntax remains open.

## D086: Set the default single-disk OS layout

Recorded: 2026-12-20. Resolves default partition sizes in D079 and D080.

When no partition schema is supplied, allocate a 1 GiB EFI partition on the first declared disk. Use its remaining usable space for an ext4 root filesystem. Do not create RAID or swap. Leave all other declared disks blank.

## D087: Delete all server-owned resources on server deletion

Recorded: 2026-12-20. Extends D006 and D054.

`server delete` powers off a running server and deletes its owned disks, configuration, logs, and faults. Remove the server's BMC endpoint. Release its address assignments, BMC port, and resource reservations.

Keep the context network available for other servers. Apply the same cleanup to partial resources retained after failed creation. Exact interrupted-deletion recovery remains to be designed.

## D088: Select contexts through a flag or saved selection

Recorded: 2026-12-20.

Use an explicit `--context` value when supplied. Otherwise, use the context selected through `mirage context use <name>`. Do not support `MIRAGE_CONTEXT` as a context selection source.

If neither source selects a context, return an error. Do not silently choose one. The exact location of the saved CLI selection remains open.

## D089: Provide human and JSON CLI output

Recorded: 2026-12-20.

Use human-readable CLI output by default. Support `--json` for machine-readable results. Send progress and errors to stderr. Keep successful structured results on stdout without progress messages mixed into them.

Use exit code 0 for success and a nonzero exit code for failure. Exact JSON response shapes, error codes, and nonzero exit-code categories remain open.

## D090: Continue accepted operations after CLI disconnect

Recorded: 2026-12-20.

Once the Mirage daemon accepts an operation, continue it if the CLI disconnects or times out. A lost CLI connection alone must not mark the simulated server as failed.

The application can reconnect and inspect progress or results through `server show` or `server list`. Actual operation failures still follow the agreed status and cleanup rules. Exact timeout controls and recovery for interrupted daemon operations remain open.

## D091: Compose different fault types on a component

Recorded: 2026-12-20. Refines D040 and D043.

Allow different fault types to remain active on the same component. Allow only one active instance of each fault type per component. Reject another injection of the same active type on that component.

Clearing one fault must preserve the effects of all other active faults. For example, NIC link-down and NIC latency can coexist. Clearing link-down restores the link while the latency fault remains active.

Exact effect composition for each supported combination remains to be defined. Do not silently clear an existing fault when injecting or clearing another fault.

## D092: Default to two redundant PSUs

Recorded: 2026-12-20. Resolves the default PSU model in D033.

Provide two redundant PSUs per simulated server by default. Each PSU can power the server alone. Failure of one supply leaves the server running and reports lost redundancy through Redfish. Failure of both supplies causes a simulated power cut.

Behaviour of the BMC during complete power loss and server power restoration remains open. Voltage thresholds and conditions that make a supply unusable remain separate details under D042.

## D093: Model BMC availability during complete PSU loss

Recorded: 2026-12-20. Refines D025, D039, and D092.

Keep Redfish available when the simulated server is normally powered off. If both PSUs fail, power off the server and make its Redfish endpoint unavailable. Restore Redfish availability when at least one PSU recovers.

The Mirage CLI remains able to inspect and clear faults through the physical host's daemon. An active independent BMC-unavailable fault still applies under D091.

## D094: Restore the last power state after PSU recovery

Recorded: 2026-12-20. Extends D044 and resolves server restoration in D092.

When sufficient PSU power returns, restore the simulated server's last power state. A server running before power loss starts again. An intentionally powered-off server remains off. Other active faults can still prevent startup.

Restoring PSU availability does not clear any other faults. Keep the fault composition and persistence rules from D043 and D091.

## D095: Do not automatically recover guest shutdowns or crashes

Recorded: 2026-12-20.

Mirage does not automatically restart a simulated server after a guest shutdown or kernel panic. The application decides recovery through server or Redfish actions.

Keep the separate restore-last-power-state rules for physical host reboot and PSU recovery. This decision does not block explicit reboot actions or reboot behaviour configured inside the guest itself.

## D096: Support jumbo frames on the private context L2 network

Recorded: 2026-12-20. Refines D009 and D070.

Support jumbo frames for private traffic within the context L2 network. Allow a context-level private network MTU setting, including 9000. Apply a consistent frame-capable MTU across the internal virtual network and guest NIC and bond configuration.

The public routed path follows its upstream MTU. Enabling private jumbo frames must not silently change the physical uplink MTU or require jumbo-frame support from the public upstream. Exact route MTU and path MTU handling remain to be designed.

Whether private L2 defaults to MTU 1500 or 9000 remains open.

## D097: Default private L2 MTU to 9000

Recorded: 2026-12-20. Resolves the private MTU default in D096.

Use MTU 9000 by default on the private context L2 network. Keep the context-level MTU override. Preserve the separate public upstream MTU requirements from D096.

## D098: Provide serial console access

Recorded: 2026-12-20.

Provide `mirage server console <name>` as a serial console for a simulated server. Console access must not depend on guest networking. Configure the initial OS to expose the serial console.

Do not include graphical console support in the current design.

## D099: Isolate private context traffic and allow physical host access

Recorded: 2026-12-20. Confirms D049.

Keep private subnets separate and non-overlapping between contexts. Do not add overlapping private networks through namespaces or VRFs to the current design.

Allow communication between simulated servers within a context. Block private-network traffic between different contexts. Allow the physical host to reach every context for SSH and testing.

## D100: Define the context create command

Recorded: 2026-12-20.

Create a context through `mirage context create <name>`. Support optional `--private-ipv4-subnet`, `--private-ipv6-subnet`, `--public-ipv4-prefix`, `--public-ipv6-prefix`, and `--mtu` flags.

Allow both public-prefix flags to repeat. Apply the agreed subnet allocation and private MTU defaults when their options are omitted. Public prefixes remain optional.

## D101: Define the server create command

Recorded: 2026-12-20.

Use `mirage server create` with the required `--cpus`, `--memory`, `--root-password`, and at least one `--disk`. Select the context under D088. Use numeric GiB for RAM and disk capacity under D074 and D081.

Support these optional creation flags:

- `--name`.
- `--os`.
- `--kernel-version`.
- `--topology`.
- `--partitioning-schema`.
- `--cloud-init`.
- `--private-ipv4` and `--private-ipv6`.
- `--public-ipv4` and `--public-ipv6`.

Apply the agreed input formats and defaults for each option. Repeat `--disk` for extra disks. Create two bonded NICs by default. Exact NIC count and throughput override syntax remains open.

## D102: Declare NICs through repeatable nic options

Recorded: 2026-12-20. Resolves NIC input syntax in D101.

Each `--nic` entry creates one NIC. Assign `nic0`, `nic1`, and subsequent names in declaration order. Do not add a separate `--nics` count or require an index field.

Accept comma-separated NIC fields, including numeric `throughput` in Gbit/s. Apply the throughput limit separately to each direction. For example, `--nic throughput=10 --nic throughput=25` declares two NICs with different limits.

If no `--nic` entries are supplied, create two default NICs. If any entries are supplied, they define the complete NIC list. Keep the agreed switch assignment and bond configuration from D070 and D071.

## D103: Replace disks by server slot

Recorded: 2026-12-20. Refines D036 and D066.

Use `mirage server disk replace <server> --slot <index> --disk <spec>` for disk replacement. Select the context under D088. Slots start at 0. Reuse the disk specification format from D081.

Attach a blank replacement with a new serial number in the selected slot. Keep partitioning and RAID rebuild with guest software or the application. Old disk file retention and fault history handling remain open.

## D104: Remove replaced disk files and preserve old identity history

Recorded: 2026-12-20. Resolves old disk handling in D103.

After a disk replacement succeeds, delete the old backing file. Keep its fault history tied to its old hardware identity. Do not transfer old disk faults to the replacement disk.

If replacement fails, retain the old file and error details for inspection. Exact interrupted-replacement recovery and resource budget transitions remain to be designed.

## D105: Use Curtin during a temporary installation boot

Recorded: 2026-12-20. Resolves the provisioning approach in D031.

Use Curtin inside a temporary installation boot of the simulated server. Mirage orchestrates the process through libvirt. Do not add a separate persistent provisioning service.

Create the final blank qcow2 disks with permanent slots and serials. Attach a temporary Ubuntu installation disk and boot it. Translate the agreed partition schema into Curtin's internal configuration. Identify target disks by stable serials and exclude the temporary installation disk from installation targets.

Deploy the selected official Ubuntu root filesystem onto the prepared partitions and arrays. Install the selected kernel, required storage packages, initramfs, and UEFI boot support. Prepare the root credentials and final guest cloud-init configuration.

After successful installation, shut down, remove the temporary installation disk, and start from the final disks. Preserve their identities, controller placement, and UEFI state across the transition.

The user-supplied cloud-init applies to the installed guest, not the temporary installer. Creation waits for disk installation and final VM startup. It does not wait for final guest cloud-init or application readiness.

Keep installation automated without ISO or PXE. Remove temporary installation files after success. Preserve logs and partial resources after failure under D054. The user authorized choosing the simplest provisioning method.

References:

- https://curtin.readthedocs.io/en/latest/topics/overview.html
- https://curtin.readthedocs.io/en/latest/topics/storage.html
- https://curtin.readthedocs.io/en/latest/topics/curthooks.html
- https://ubuntu.com/docs/public-images/public-images-reference/artifacts/

## D106: Use private context addresses for the host gateway

Recorded: 2026-12-20. Refines D019 and D047.

The physical host acts as the context router. Use the first usable private IPv4 address as the context gateway, such as `10.1.0.1`. Use the private IPv6 prefix's `::1` address as its IPv6 gateway.

Guest public addresses use the same context router. Do not consume an extra public address from each routed prefix for a gateway. Keep private-source NAT and public-source routing separate under D051.

## D107: Configure multicast at context level

Recorded: 2026-12-20.

Provide a context-level option to enable or disable multicast. Enable multicast by default. Apply the policy to the context's single network rather than selecting a policy separately for each server.

The exact disabling scope remains open. IPv6 neighbour discovery and LACP use multicast control traffic. Preserve the distinction between application multicast policy and the control traffic needed for basic network operation. IGMP or MLD snooping is a separate implementation concern.

## D108: Use Google and Cloudflare for guest DNS

Recorded: 2026-12-20.

Configure Google as the primary DNS provider and Cloudflare as secondary for both address families. Use these default resolver addresses:

| Address family | Google primary | Cloudflare secondary |
| --- | --- | --- |
| IPv4 | `8.8.8.8` | `1.1.1.1` |
| IPv6 | `2001:4860:4860::8888` | `2606:4700:4700::1111` |

Supply the resolver addresses through initial guest cloud-init. Do not use the earlier proposed physical host upstream DNS discovery as the default. Resolver ordering expresses the configured preference, not a promise about every guest resolver's query behaviour.

References:

- https://developers.google.com/speed/public-dns/docs/using
- https://developers.cloudflare.com/1.1.1.1/ip-addresses/

## D109: Keep network configuration inside the context

Recorded: 2026-12-20. Refines D009 and D100.

Each context has exactly one network. Treat private subnets, routed public prefixes, gateway addresses, DNS, private MTU, and multicast policy as context network configuration.

Servers inherit this network configuration and retain their individual NIC and address inputs. Do not add a separate network resource selection or network create command for the application.

## D110: Defer multicast-disable details

Recorded: 2026-12-20. Refines D107.

Defer the exact multicast disabling scope for later discussion. Do not treat the proposed control-traffic exceptions as approved. Keep the agreed context-level multicast setting and enabled default.

## D111: Expose Redfish over HTTPS with a generated certificate

Recorded: 2026-12-20. Resolves transport in D039.

Expose fake BMC endpoints as `https://host_ip:assigned_port`. Mirage generates and retains a self-signed certificate. Keep it stable across restarts. Provide its certificate path through the CLI so the local application can trust it.

Keep the fixed `operator` username and generated per-server password under D056 and D057. Exact authentication methods remain to be agreed.

Reference: https://www.dmtf.org/sites/default/files/standards/documents/DSP0266_1.23.0.pdf

## D112: Support Basic authentication and Redfish sessions

Recorded: 2026-12-20. Resolves authentication methods in D111.

Support HTTP Basic authentication over HTTPS using `operator` and the generated per-server password. Also support Redfish session login and the returned session token.

Keep sessions in memory. Clients log in again after a Mirage daemon restart. Keep credentials stable across restarts. Bind sessions to the relevant simulated BMC rather than sharing authentication across unrelated servers.

## D113: Define the minimum Redfish resource scope

Recorded: 2026-12-20. Refines D025 and D035.

Expose this minimum Redfish scope:

| Resource | Information or actions |
| --- | --- |
| System | Identity, power state, overall health, and power actions |
| Processors | Sockets, cores, threads, and health |
| Memory | DIMM identity, capacity, location, health, and ECC counters |
| Network | NIC identity, link state, health, and error counters |
| Storage | Disk identity, capacity, presence, and health |
| Chassis | PSUs, voltage readings, fans, temperatures, and redundancy |
| Manager | Fake BMC identity and status |
| Logs | Hardware health and fault events |
| Sessions | Login, token use, and logout |

Storage inventory describes simulated disks. Guest software RAID remains the application's responsibility. Exact standard resource paths, schemas, event identifiers, and sensor threshold values remain to be specified.

## D114: Keep sensor effects explicit

Recorded: 2026-12-20. Refines D033 and D042.

Sensor warnings change reported readings, health, and events without automatic side effects. A low-voltage warning does not automatically fail a PSU. Fan failure does not automatically increase temperature. Temperature warnings do not automatically throttle or power off the simulated server.

Use explicit faults for operational effects such as CPU throttling or PSU failure. Preserve the defined guest-visible effects of memory and NIC error modes. Do not treat them as sensor-only warnings.

## D115: Select fault targets explicitly or randomly by count

Recorded: 2026-12-20. Resolves component selection in D034.

Allow repeatable `--component` flags to select exact component IDs. Alternatively, allow `--count` to randomly select the requested number of eligible healthy components on the selected server. Do not expose `--seed`.

Do not combine explicit component selection with count selection. Reject a count greater than the number of eligible components. Record and return the actual selected identities so the application can inspect what failed. Keep that selection fixed for the fault's lifetime and across daemon recovery.

## D116: Preserve failed DIMMs and exclude their capacity at boot

Recorded: 2026-12-20. Refines D034, D037, and D043.

Keep failed DIMMs visible as failed in Redfish. Exclude their capacity from usable RAM on the next boot. Block power-on if no usable RAM remains. For example, five 16 GiB DIMMs with two failed provide 48 GiB of boot-time usable RAM.

Clearing a DIMM fault makes its capacity available on the next boot. Do not hot-add restored RAM or revive affected workloads. Keep the required live error effects under D037.

Do not automatically reset or reboot the guest to apply these changes. Guest, daemon, and physical host restarts must not reset hardware faults to healthy state. Only defined explicit clearing or repair, or a configured timer expiry, ends a fault under D040 and D043.

Keep the separate host reboot and PSU power restoration policies under D044 and D094. Those policies do not clear faults. Exact handling of a NUMA node that loses all local memory remains a backend design requirement.

## D117: Distinguish temporary disk removal from replacement

Recorded: 2026-12-20. Refines D036, D103, and D104.

Injecting `disk-remove` unplugs the original disk but retains its backing file and serial number. Clearing that fault reattaches the same disk in its original slot.

Disk replacement inserts a blank disk with a new serial in the selected slot. Delete the old backing file after successful replacement under D104.

Mirage does not partition a reattached or replacement disk or rebuild guest RAID. Guest software or the application handles recovery. Clearing a fault that targeted an old replaced disk must not affect the replacement.

## D118: Put hardware operations on components and use fault presets

Recorded: 2026-12-20.

Put hardware behaviour in component operations that can also be invoked manually through component commands. Fault presets coordinate those same operations inside the daemon. Do not implement another copy of the behaviour or spawn CLI processes to perform preset steps.

The fault group selects targets, records their configuration before changes, invokes component operations, and manages duration and cancellation. Store the target identities, preset parameters, previous configuration, applied changes, and optional expiry in each active fault record.

## D119: Restore saved configuration when cancelling a fault

Recorded: 2026-12-20. Refines D040, D043, and D118. Replaces the effect-preservation guarantee in D091 when snapshot restoration conflicts with later changes.

Use simple snapshot restoration when clearing a fault or applying its configured expiry. Restore the affected component's saved configuration from before the preset ran. The user explicitly accepts overwriting later configuration changes. Do not add configuration merging or conflict checks to protect those later changes.

Keep support for different fault types on one component and reject duplicate active instances of the same type. Snapshot restoration can overwrite another fault's effects. Other fault records remain independent. An active record means it has not been cancelled or expired, not that later operations cannot have changed the component again. Report actual component state separately.

Persist component configuration after manual operations, preset application, and cancellation. Recovery restores that current persisted configuration and the recorded targets, snapshots, and expiry times. Do not rerun an active preset solely because the daemon restarted.

Snapshots contain component configuration. They do not restore process memory, repair guest RAID, erase error history, or undo delivered hardware errors. Preserve stable target identity checks under D117. Never restore an old disk's configuration onto its replacement.

## D120: Revert fault presets explicitly without automatic expiry

Recorded: 2026-12-20. Replaces automatic fault expiry in D040 and D043 and the timer-related parts of D116, D118, and D119.

Remove automatic fault cancellation and expiry. Do not expose a fault `--duration` option or store an expiry timestamp. Do not add an expiry scheduler for fault presets.

Create a fault record, capture the previous component configuration, and run the preset through component operations. Keep the record until the user explicitly reverts it or deletes its owning resource. Reboots and daemon recovery do not automatically revert faults.

Use an explicit revert command to restore the saved configuration under D119. The CLI draft uses `mirage fault revert <id>` in place of `fault clear`. Keep the accepted simple restoration policy, including overwriting later configuration changes and protecting replacement hardware identities.

Persist the current component configuration and fault records. Recovery does not replay presets or revert them automatically. Timers used for explicit server actions, such as a power-cycle delay, are separate from fault expiry and are unchanged by this decision.

## D121: Finish product design and DX before backend mechanisms

Recorded: 2026-12-20.

Defer backend mechanism discussions. Focus the current discussion on product behaviour, command design, inputs, outputs, and operator workflows.

Keep guest-visible fault behaviours as requirements. Defer how DIMM, ECC, NIC I/O, and other faults are implemented. Likewise, defer detailed backend networking and recovery mechanisms. Preserve already selected architecture choices unless a later decision replaces them.

Complete the product and DX contract before returning to backend mechanisms. Do not implement code during this discussion under D001.

## D122: Rename the service command and add installation commands

Recorded: 2026-12-20. Refines D004.

Rename the foreground daemon entry point from `mirage daemon` to `mirage server`. Include installation and uninstallation commands in the product design.

The simulated machine commands currently use the same `server` name. Their namespace needs resolution. The current CLI draft proposes `mirage metal` for simulated machines and root `mirage install` and `mirage uninstall` for service management. Those exact namespace choices remain under review.

## D123: Keep status as the dedicated diagnostic command

Recorded: 2026-12-20.

Keep `mirage status`. Remove the separate `doctor` command. Simplify the draft's extra root utilities so status is the dedicated diagnostic entry point. Keep ordinary command help.

The draft removes separate version and shell-completion commands. Version information can be reported through status. No backend capability mechanism is selected by this decision.

## D124: Default to five fans and a fixed temperature profile

Recorded: 2026-12-20.

Provide five fans by default, with IDs `fan-0` through `fan-4`. Use a synthetic normal fan reading of 5000 RPM.

The user authorized choosing temperature defaults. Provide one inlet sensor, one sensor per CPU socket, one per DIMM, and one per disk. Use these synthetic normal readings:

| Sensor | Normal reading |
| --- | --- |
| Inlet | 25 degrees Celsius |
| CPU socket | 40 degrees Celsius |
| DIMM | 35 degrees Celsius |
| Disk | 30 degrees Celsius |

These values are simulation defaults, not specifications for physical hardware. Keep readings stable until explicitly changed. Preserve the no-cascade behaviour in D114.

## D125: Keep context network configuration immutable

Recorded: 2026-12-20. Refines D100 and D109.

Keep context network configuration fixed after creation. This includes private subnets, public prefixes, gateways, DNS, MTU, and multicast policy. Remove the proposed `context set` command and public-prefix update flags.

Context deletion and selection remain available. Operational switch and server component controls remain available for simulation. Changing a switch's runtime state is not changing the context's network configuration. Multicast-disable semantics remain deferred under D110.

## D126: Keep daemon and server command names

Recorded: 2026-12-20. Replaces the service rename and machine namespace proposal in D122.

Keep `mirage daemon` as the foreground daemon entry point. Keep `mirage server ...` for simulated machine commands. Use `--server` to select a machine in fault and event commands. Drop the proposed `mirage metal` namespace.

Keep installation and uninstallation in the product design. Their detailed behaviour remains under review. Other decisions are unchanged.

## D127: Leave network isolation between selected machines to guests

Recorded: 2026-12-20.

Do not add Mirage commands or presets that isolate selected pairs of machines. The application can configure such network isolation inside the guests.

Keep the agreed switch, NIC, link, and traffic impairment controls. This decision removes the open product question about filtering traffic between selected machines.

## D128: Use memory for the component command group

Recorded: 2026-12-20.

Use `mirage server memory list`, `show`, and `set` for memory component operations. Select an individual stick with `--component dimm-0` or another stable DIMM ID.

Keep DIMM identities and NUMA mappings in inventory and topology input. This naming decision does not change memory fault behaviour or approve the other proposed component options.

## D129: Define installation and uninstallation behaviour

Recorded: 2026-12-20. Resolves the installation behaviour left open in D122 and D126.

`mirage install` registers the daemon service, enables it at host boot, and starts it.

`mirage uninstall` stops the daemon and removes its service registration. Preserve all simulation data, including contexts, disks, fault records, and credentials.

Require all simulated machines to be powered off before uninstall. Reject uninstall if any machine is powered on. Require explicit power-off first. Do not shut down machines automatically as part of uninstall.

Keep service installation mechanisms deferred under D121.

## D130: Validate context names consistently

Recorded: 2026-12-20.

Require context names to be unique on the physical host. Allow 1–63 characters using lowercase ASCII letters, digits, and hyphens. Require the first and last characters to be a letter or digit.

Use the same character and length rules as server names. Examples include `lab`, `atlas-test`, and `rack-01`.

## D131: Default power-cycle delay to five seconds

Recorded: 2026-12-20.

Use a 5-second delay for `mirage server power-cycle NAME`. Allow `--delay` to override the delay, such as `--delay 2s`.

Power off immediately, wait for the requested delay, then attempt power-on. Keep active hardware faults in effect. Report the reason if they block power-on.

## D132: Keep logs and events and leave waiting to the application

Recorded: 2026-12-20. Resolves the observation command proposals in the CLI draft.

Remove the proposed `mirage server wait` command. The application handles waiting for status changes and guest readiness.

Keep `mirage server logs NAME` for provisioning and hypervisor logs. Support `--follow`.

Keep `mirage events` for resource changes, power actions, fault transitions, and simulated hardware health events. Support `--server NAME` and `--follow`.

This decision does not change command completion rules, client timeouts, or the explicit power-cycle delay.

## D133: Omit CPU error injection

Recorded: 2026-12-20.

Drop CPU error injection from the product design. Remove the proposed CPU `--error` and `--error-rate` controls and CPU error presets.

Keep CPU inventory, socket and NUMA topology, and resizing while powered off. Memory ECC requirements remain unchanged. Other proposed CPU controls remain unapproved.

## D134: Confirm memory stick failure and recovery commands

Recorded: 2026-12-20. Confirms the memory state control proposed in the CLI draft.

Use `mirage server memory set NAME --component ID --state failed` to fail an individual stick. Use `--state healthy` to mark it healthy again.

Keep the agreed live failure effects and next-boot capacity rules. Do not automatically reboot the server or hot-add recovered capacity. Changing state does not undo delivered memory errors.

Memory ECC remains required. Its exact command parameters remain under review. The new request for memory transfer-rate limiting in MT/s is not yet a selected design.

## D135: Confirm memory ECC controls and omit speed limiting

Recorded: 2026-12-20. Resolves the open ECC controls and memory speed question in D134.

Keep `--error none|correctable|uncorrectable` on `mirage server memory set`. Use `--error-rate NUMBER` to specify error events per second for the selected DIMM.

Use `--error none` to stop future error injection. Do not undo delivered errors or erase error counters. Keep the agreed guest-controlled response to uncorrectable memory errors.

Memory speed and MT/s limiting are not required. The user asked about feasibility only. Do not keep this feature as deferred work or add a reported-speed control.

## D136: Confirm disk fault control options

Recorded: 2026-12-20.

Keep these controls on `mirage server disk set NAME --slot N`:

| Option | Behaviour |
| --- | --- |
| `--read-error-percent NUMBER` | Fail the configured percentage of read requests, from 0 to 100. |
| `--write-error-percent NUMBER` | Fail the configured percentage of write requests, from 0 to 100. |
| `--latency DURATION` | Add the configured delay to each I/O request. |
| `--predictive-failure=true\|false` | Report or remove a predictive disk failure warning without failing I/O. |

Zero removes an error percentage or added latency. Use `false` to remove the predictive warning. These changes do not repair guest filesystems or RAID.

Keep the agreed throughput and IOPS controls. This decision does not approve the separate reported-health override proposal.

## D137: Confirm NIC impairment control options

Recorded: 2026-12-20.

Keep link up/down and throughput controls on `mirage server nic set NAME --component ID`. Keep these additional impairment controls:

| Option | Behaviour |
| --- | --- |
| `--loss NUMBER` | Drop the configured percentage of packets, from 0 to 100. |
| `--latency DURATION` | Add packet delay. |
| `--jitter DURATION` | Vary the added delay. |
| `--rx-error-percent NUMBER` | Simulate receive I/O errors as a percentage. |
| `--tx-error-percent NUMBER` | Simulate transmit I/O errors as a percentage. |
| `--flap-interval DURATION` | Alternate link up/down at the configured interval. |

Use `--direction rx|tx|both` for delay, jitter, and packet loss. Interpret directions from the guest. Default to `both`. Receive and transmit error controls already specify their directions.

Zero disables the corresponding impairment. Stopping flapping leaves the link in its current state. Keep settings persistent until explicitly changed. Do not automatically reset them.

This decision does not approve the separate reported-health override proposal. Backend mechanisms remain deferred under D121.

## D138: Apply NIC traffic impairments in both directions

Recorded: 2026-12-20. Replaces the direction selector in D137.

Apply NIC delay, jitter, and packet loss in both directions. Remove the proposed `--direction` option. Both directions are the fixed behaviour, not an overridable default.

Keep `--rx-error-percent` and `--tx-error-percent` as separate controls for receive and transmit I/O errors.

## D139: Confirm PSU controls and normal voltage readings

Recorded: 2026-12-20. Refines D042 and confirms the PSU control options in the CLI draft.

Target an individual supply with `mirage server psu set NAME --component ID`. Use `psu-0` and `psu-1` as the default supply IDs.

Keep these controls:

| Option | Behaviour |
| --- | --- |
| `--state healthy\|failed` | Simulate a working or failed supply. |
| `--input-power present\|absent` | Simulate connecting or disconnecting its input power feed. |
| `--input-voltage NUMBER` | Set reported input voltage in volts. |
| `--output-voltage NUMBER` | Set reported output voltage in volts. |
| `--voltage-jitter NUMBER` | Vary output voltage by plus or minus the configured number of volts. |
| `--health ok\|warning\|critical` | Set reported PSU health. |

Use synthetic normal readings of 230 V input and 12 V output. Default voltage jitter is 0 V.

A failed supply or absent input makes that PSU unavailable. One available supply keeps the server running. Losing both cuts power and makes Redfish unavailable. Follow D092 through D094 for redundancy and recovery, including restoring the previous machine power state.

Voltage and health settings affect reporting without automatically failing the PSU. This decision approves the PSU health control only. Other components' proposed health overrides remain under review.

## D140: Confirm fan control options

Recorded: 2026-12-20. Confirms the fan control options in the CLI draft and preserves D124 defaults.

Use `mirage server fan set NAME --component ID` to control an individual fan. Keep these options:

| Option | Behaviour |
| --- | --- |
| `--state healthy\|failed` | Set the fan condition. |
| `--rpm NUMBER` | Set reported speed in RPM. |
| `--health ok\|warning\|critical` | Set reported fan health. |

Keep five fans by default, with IDs `fan-0` through `fan-4`. Each initially reports 5000 RPM.

Change only supplied fields. For a failed fan with a stopped rotor, explicitly set `--state failed --rpm 0 --health critical`. Recovery requires explicit changes. Do not reset other fields automatically.

Fan failure does not automatically raise temperatures, throttle CPUs, or power off the machine. Preserve the no-cascade policy in D114.

## D141: Confirm temperature control options

Recorded: 2026-12-20. Confirms temperature controls in the CLI draft and preserves D124 defaults.

Use `mirage server temperature set NAME --component ID` for an individual temperature sensor. Keep `--temperature NUMBER` for its reading in degrees Celsius. Keep `--health ok|warning|critical` for reported sensor health.

Keep synthetic default readings of 25 degrees Celsius for inlet, 40 for CPU, 35 for DIMM, and 30 for disk.

Readings and health stay as set until explicitly changed. Change only supplied fields. High temperature does not automatically throttle or power off the machine under D114.

## D142: Put switch commands in a root command group

Recorded: 2026-12-20. Replaces the proposed `mirage context switch` command grouping.

Use `mirage switch list`, `mirage switch show --component ID`, and `mirage switch set --component ID`.

Switches remain owned by their context. Use the selected context under D088, with `--context NAME` taking precedence over the saved selection. Do not require a positional context name or introduce switches shared across contexts.

The command group change does not approve the remaining proposed switch runtime details.

## D143: Confirm the switch command format

Recorded: 2026-12-20. Confirms the switch interface after the grouping change in D142.

Use the same `list`, `show`, and `set` format as other named components. Select a switch with `--component ID`. Set its runtime state with `--state up|down` under the root `mirage switch` group.

Keep the fixed pair, `switch-a` and `switch-b`. Do not add switch creation, deletion, or inter-switch link controls. Context selection follows D142.

## D144: Confirm BMC availability and latency controls

Recorded: 2026-12-20.

Keep `mirage server bmc set NAME --state available|unavailable` and `--latency DURATION`. The BMC is a singleton and needs no component selector.

Unavailable makes Redfish unreachable without powering off the machine. Available restores access only when sufficient PSU power is available. Complete PSU loss can still make Redfish unavailable under D093.

Latency adds response delay. Zero removes it. Keep these settings persistent until explicitly changed.

## D145: Select switches with positional names

Recorded: 2026-12-20. Replaces the switch `--component` selector in D142 and D143.

Use `mirage switch list`, `mirage switch show SWITCH`, and `mirage switch set SWITCH --state up|down`.

Use a positional name such as `switch-a` for show and set. Do not expose `--component` on these switch commands. Keep context selection through `--context` or the saved selection under D142.

This change applies to switch resource commands. Server hardware and fault target selectors remain unchanged.

## D146: Confirm health overrides for CPU, memory, disks, and NICs

Recorded: 2026-12-20. Resolves the remaining reported-health override proposals for these component groups.

Keep `--health ok|warning|critical` on CPU, memory, disk, and NIC set commands. Use the same health option already accepted for PSUs, fans, and temperature sensors.

A health override changes reporting only. Operational settings still control availability, errors, and performance. Setting health does not clear faults or counters. Change only the supplied fields.

This decision does not approve the remaining proposed CPU capacity control or add CPU error injection.

## D147: Omit CPU performance controls

Recorded: 2026-12-20. Resolves the CPU capacity proposal left open in D133 and D146.

Remove `--capacity-percent` from the product design. Do not add CPU performance limits or CPU throttling presets.

Keep CPU inventory, health reporting, socket and NUMA topology, and resizing while powered off. CPU set commands retain the agreed reported-health option. CPU error injection remains excluded under D133.

## D148: Confirm the memory fault presets

Recorded: 2026-12-20.

Keep these built-in memory presets:

| Preset | Changes |
| --- | --- |
| `memory-failure` | Set stick state to failed and reported health to critical. |
| `memory-correctable-error` | Enable correctable ECC errors and set reported health to warning. |
| `memory-uncorrectable-error` | Enable uncorrectable ECC errors and set reported health to critical. |

Use the `memory-` prefix to match the command group. Keep DIMM identities such as `dimm-0` for target selection.

Default ECC preset error rates to 1 event per second per selected stick. Allow an override through `--error-rate`. Keep explicit component selection or random count selection under D115.

Use the same component operations as manual controls. Reversion restores captured configuration. It does not undo delivered errors, revive workloads, or hot-add recovered memory.

## D149: Refine disk disconnection naming and allow random slowdown defaults

Recorded: 2026-12-20. Refines the disk preset proposal.

Describe temporary loss of the disk connection rather than permanent disk removal. Keep detach and reattach behaviour under D117. Retain the original backing data, serial, and slot. The draft proposes `disk-disconnect` as the replacement preset name. That exact name remains under review.

Allow `disk-slow` without explicit performance parameters. In that case, select random slowdown values within defined ranges. Do not require at least one slowdown parameter as the earlier draft proposed.

The exact random ranges and the handling of partially supplied slowdown parameters remain proposals for review. Do not treat them as approved defaults yet.

## D150: Support exact and random disk fault target selection

Recorded: 2026-12-20. Refines disk fault targeting under D115.

Allow repeated `--slot N` flags on disk fault creation to select multiple exact disks. For example, `--slot 0 --slot 2` selects those two disks. This does not change direct disk actions to accept multiple slots.

If no slots are supplied, allow `--count N` to select that many distinct random eligible disks. If neither slots nor count are supplied, select one random eligible disk.

Reject combining explicit slots with count. Reject duplicate or invalid slots. Require a positive count and reject a count greater than the number of eligible disks.

Record and return selected disk identities. Keep the selection fixed across recovery. A replacement must not inherit a fault targeting the old disk. Do not add a seed option.

Keep other preset target selection rules unchanged. Omitted disk selectors never mean all disks.

## D151: Confirm NIC presets with random link flapping intervals

Recorded: 2026-12-20. Refines the fixed flap interval example in D137.

Keep these built-in NIC presets:

| Preset | Default changes |
| --- | --- |
| `nic-down` | Set link down, disable flapping, and report critical health. |
| `nic-flap` | Alternate link up/down at random intervals from 2 to 4 seconds. Report warning health. |
| `nic-loss` | Set packet loss to 10 percent and reported health to warning. |
| `nic-delay` | Add 100 ms delay, with optional jitter, and report warning health. |
| `nic-rx-error` | Set receive errors to 5 percent and reported health to warning. |
| `nic-tx-error` | Set transmit errors to 5 percent and reported health to warning. |
| `nic-slow` | Set throughput to an explicit value or random 10–50 percent of the current limit. Report warning health. |
| `nic-blackhole` | Set packet loss to 100 percent and reported health to critical. Leave carrier state unchanged. |

Use matching component option names for configurable values. Delay, jitter, and loss always apply in both directions. Receive and transmit errors remain separate under D138.

For flapping, sample a new interval for each transition. Support a fixed duration or range through `--flap-interval`, such as `2s..4s`. Preserve configured bounds across recovery. Keep this interval variation separate from packet-delay jitter.

For random throughput, choose and record a valid positive limit once per selected NIC. Do not increase the existing limit or reroll this parameter on restart. Do not add a seed option.

Repeat `--component ID` for exact NICs or use `--count N` for distinct random eligible NICs. Omit both to select one random eligible NIC. Reject duplicate targets and combining exact targets with count. Keep selected identities fixed across recovery.

## D152: Confirm PSU fault presets

Recorded: 2026-12-20.

Keep these built-in PSU presets:

| Preset | Default changes |
| --- | --- |
| `psu-failure` | Set supply state to failed and reported health to critical. |
| `psu-input-loss` | Set input power to absent and reported health to critical. |
| `psu-undervoltage` | Set output voltage to 10 V and reported health to warning. |
| `psu-overvoltage` | Set output voltage to 14 V and reported health to warning. |
| `psu-unstable-voltage` | Set output variation to plus or minus 1 V and reported health to warning. |

Use `--input-voltage` or `--output-voltage` to override readings for undervoltage and overvoltage. Apply the default output reading only when neither voltage option is supplied. Use `--voltage-jitter` to override unstable-voltage variation.

Voltage presets affect readings and health without automatically failing supplies. Failure and input loss affect available power. Preserve the redundancy, Redfish availability, and power recovery rules under D092 through D094.

Repeat `--component ID` for exact supplies or use `--count N` for distinct random eligible supplies. Omit both to select one random eligible supply. Reject duplicate targets and combining exact targets with count. Keep selected identities fixed across recovery.

## D153: Confirm fan fault presets

Recorded: 2026-12-20.

Keep `fan-failure` and `fan-slow` as built-in presets. Fan failure sets state to failed, reported speed to 0 RPM, and reported health to critical.

Fan slow sets reported health to warning. Accept an explicit speed through `--rpm`. Otherwise, choose 20–50 percent of the current RPM once per selected working fan. Choose a valid positive speed without increasing the existing speed. Record the selected value and preserve it across recovery.

Repeat `--component ID` for exact fans or use `--count N` for distinct random eligible fans. Omit both to select one random eligible fan. Reject duplicate targets and combining exact targets with count. Keep selected identities fixed across recovery.

Neither preset automatically changes temperature, throttles CPUs, or changes machine power. Reversion restores captured fan configuration.

## D154: Confirm temperature fault presets

Recorded: 2026-12-20.

Keep `temperature-high` and `temperature-critical` as built-in presets. High reports warning health. Critical reports critical health.

Use these synthetic default readings in degrees Celsius:

| Sensor | High | Critical |
| --- | --- | --- |
| Inlet | 40 | 50 |
| CPU | 85 | 100 |
| DIMM | 70 | 85 |
| Disk | 60 | 75 |

Allow `--temperature NUMBER` to override the reading. These defaults do not define physical hardware limits or automatic thermal reactions.

Repeat `--component ID` for exact sensors or use `--count N` for distinct random eligible sensors. Omit both to select one random eligible sensor. Keep selected identities fixed across recovery.

Presets change reported readings and health. They do not automatically change fan speed, throttle CPUs, or power off the machine. Reversion restores captured sensor configuration.

## D155: Confirm the switch failure preset

Recorded: 2026-12-20.

Keep `switch-down` as the switch fault preset. Invoke the same operation as `mirage switch set SWITCH --state down`.

Use the selected context or `--context NAME`. Do not accept a server selector. Repeat `--component ID` for exact switches or use `--count N` for distinct random eligible switches. Omit both to select one random eligible switch. Keep selected identities fixed across recovery.

A down switch makes its attached NIC links unavailable. The other switch keeps working. Losing both removes connectivity through both switches without changing machine power or directly disabling BMC endpoints.

Reversion restores captured switch state. It does not change individual NIC configuration. A NIC whose own link state is down remains down after switch recovery.

Keep inter-switch link controls excluded.

## D156: Confirm BMC fault presets

Recorded: 2026-12-20.

Keep `bmc-unavailable` and `bmc-slow` as built-in presets. BMC unavailable makes Redfish unreachable without changing machine power. BMC slow adds 500 ms response delay by default. Allow an override through `--latency DURATION`.

Require `--server NAME`. Each server has one BMC, so reject component, slot, and count selectors for these presets.

Keep the Mirage CLI accessible through the Unix socket when the simulated BMC is unavailable. Reversion restores captured BMC configuration. It does not clear other faults or override PSU power requirements. Complete PSU loss can still prevent Redfish access.

## D157: Default memory fault targeting to one random stick

Recorded: 2026-12-20. Refines D115 and D148 for memory preset target selection.

If neither component selectors nor count are supplied, select one random eligible stick on the selected server. Use this default for memory presets, consistent with the other hardware presets.

Keep repeatable `--component ID` for exact sticks and `--count N` for distinct random eligible sticks. Do not combine exact selectors with count. Record selected identities and keep them fixed across recovery. Do not add a seed option.

This default does not mean all memory sticks. BMC presets still target the selected server's single BMC under D156.

## D158: Finalize disk presets and random slowdown defaults

Recorded: 2026-12-20. Resolves the preset naming and default ranges left open in D149.

Keep these disk presets:

| Preset | Changes |
| --- | --- |
| `disk-disconnect` | Temporarily detach the original disk while retaining its data and identity. |
| `disk-read-error` | Set read errors to 100 percent by default and report critical health. |
| `disk-write-error` | Set write errors to 100 percent by default and report critical health. |
| `disk-io-error` | Set both read and write errors to 100 percent by default and report critical health. |
| `disk-slow` | Apply supplied slowdown settings or random defaults and report warning health. |
| `disk-predictive-failure` | Report predictive failure and warning health without failing I/O. |

Allow error percentage overrides through matching component option names.

For disk slow without performance flags, choose all three settings once per selected disk:

| Setting | Random default |
| --- | --- |
| Throughput | 10–50 percent of the current limit. |
| IOPS | 10–50 percent of the current limit. |
| Added latency | Current delay plus a random 10–100 ms. |

If any performance flags are supplied, change only those settings. Random defaults must use valid positive limits without increasing existing limits. Record chosen values and preserve them across restarts. Do not add a seed option.

Keep exact and random disk targeting under D150. Reverting disk disconnect reattaches the retained original disk. Replacement remains a separate action. Reversion and replacement do not repair guest filesystems or RAID.

## D159: Preserve partial fault application for explicit recovery

Recorded: 2026-12-20.

Validate all selected targets and parameters before changing anything. If an operation fails during fault application, stop. Keep changes already made. Do not roll them back automatically.

Return a nonzero error with the fault ID and results for each target. Preserve the fault record and its captured configuration. Let the user inspect the record and explicitly revert affected targets.

For example, if application changes disk 0 but fails on disk 2, keep disk 0's changed configuration until explicit recovery.

## D160: Keep configuration and persistent data under the Mirage data root

Recorded: 2026-12-20.

Store Mirage configuration and persistent data under `/var/lib/mirage/`. Use `/var/lib/mirage/config.json` for daemon configuration. Keep contexts, server metadata, disks, fault records, logs, and BMC credentials under the same data root.

Do not use the proposed `/etc/mirage/config.json` location. Keep the runtime Unix socket at `/run/mirage/mirage.sock`.

Install uses these locations. Uninstall preserves configuration and persistent data under D129.

## D161: Set the default host RAM reserve

Recorded: 2026-12-20. Resolves the RAM reserve default in D052.

Reserve 5 percent of physical RAM, with a minimum of 2 GiB. Make the reserve configurable in `/var/lib/mirage/config.json`.

Reject a server start when the remaining RAM budget is insufficient. Keep the no-RAM-overcommit rule under D052. This decision does not finalize per-server memory overhead accounting.

## D162: Set the default host storage reserve

Recorded: 2026-12-20. Resolves the storage reserve default in D053.

Reserve 5 percent of the capacity of the filesystem backing `/var/lib/mirage/`, with a minimum of 10 GiB. Make the reserve configurable in `/var/lib/mirage/config.json`.

Count each disk's full advertised capacity, including disks on stopped servers and retained detached disks. Reject new allocations when the remaining budget is insufficient.

Keep sparse qcow2 files and the no-storage-overcommit rule under D053. This decision does not finalize storage overhead accounting or handling of space consumed outside Mirage.

## D163: Set the BMC port allocation range

Recorded: 2026-12-20. Resolves the default port range left open in D055.

Default the BMC port range to 20000–29999. Make the range configurable in `/var/lib/mirage/config.json`.

Automatically assign an unused port to each server. Keep the port stable across restarts and unique across contexts. Release it when the server is deleted. Return a clear error when no port is available.

Keep the existing rule that callers cannot choose a BMC port during server creation.

## D164: Bind BMC endpoints to wildcard IPv4 and IPv6 addresses

Recorded: 2026-12-20. Resolves the default BMC bind address left open in D039.

Bind BMC endpoints to the host wildcard IPv4 address `0.0.0.0` and wildcard IPv6 address `::`. Use the same assigned server port for both families. Listen on IPv6 where enabled on the host.

Allow a host-wide address list in `/var/lib/mirage/config.json` to restrict where BMCs listen. Applications use `https://HOST_IP:PORT` with the assigned port.

Keep the CLI-to-daemon interface on the local Unix socket under D005. BMC endpoints remain HTTPS Redfish endpoints under D111.

## D165: Restrict daemon control to root

Recorded: 2026-12-20.

Set `/run/mirage/mirage.sock` ownership to `root:root` and permissions to `0600`. Restrict daemon control through this socket to root. Run CLI commands that contact the daemon as root or through `sudo`.

Redfish access continues to use each BMC's generated credentials and fixed `operator` username. This decision does not change the Redfish access model.

## D166: Apply host configuration changes on daemon startup

Recorded: 2026-12-20.

Read `/var/lib/mirage/config.json` when the daemon starts. Apply edits through a daemon restart. Keep existing VMs running and preserve active faults during that restart.

Apply reserve changes to future server starts and storage allocations. Keep existing VMs and disks when their usage exceeds the new budget.

Report invalid configuration clearly. Do not silently discard configuration errors.

## D167: Confirm the host configuration format

Recorded: 2026-12-20.

Use this JSON format for `/var/lib/mirage/config.json`:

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
    "bind_addresses": ["0.0.0.0", "::"],
    "port_range": {
      "start": 20000,
      "end": 29999
    }
  }
}
```

Missing fields use the agreed defaults. Unknown fields and invalid values return clear errors. Install creates this file if missing and preserves an existing file.

## D168: Confirm CLI error output for automation

Recorded: 2026-12-20. Refines the output contract under D089.

Use exit code 0 for success and 1 for command failure. With `--json`, put results on stdout and one JSON error object on stderr. Suppress human progress output in JSON mode.

Use an outer `error` object. Require its `code` and `message` fields. Include `field`, `resource`, or `details` when applicable. Partial-failure details include the fault ID and per-target results.

Use these stable codes: `INVALID_ARGUMENT`, `NOT_FOUND`, `CONFLICT`, `RESOURCE_EXHAUSTED`, `UNSUPPORTED`, `UNAVAILABLE`, `TIMEOUT`, `PARTIAL_FAILURE`, and `INTERNAL`.

Example:

```json
{
  "error": {
    "code": "INVALID_ARGUMENT",
    "message": "Disk size must be greater than zero.",
    "field": "disks[0].size"
  }
}
```

## D169: Use the shorter kernel option name

Recorded: 2026-12-20. Replaces the flag name in D085 and resolves the kernel version input format.

Use `--kernel RELEASE` instead of `--kernel-version`. Accept the exact full kernel release shown by `uname -r`, including the flavour suffix. For example, use `--kernel 6.8.0-147-generic`.

Reject version prefixes and ranges. Require the requested release to be available for the selected Ubuntu release. Return an error if unavailable, without fallback under D085.

When the flag is omitted, keep the latest-kernel selection policy under D084.

## D170: Serialize conflicting operations on each resource

Recorded: 2026-12-20.

Use resource-level mutual exclusion for conflicting mutations. Different commands that change the same component must share its lock. Unrelated components can proceed concurrently. Keep read access available for status and progress inspection.

Block conflicting child changes during deletion, topology resize, or replacement. Protect shared budget, address, and port reservations as well. Keep one daemon as the owner of host state.

Capture fault configuration under the affected resource locks before applying changes. Do not let another mutation race between capture and application. Exact synchronization mechanics remain part of backend design.

## D171: Reconcile state after a daemon crash or restart

Recorded: 2026-12-20. Refines recovery under D043, D119, and D166.

Reconcile persisted metadata with observed resources after a daemon crash or restart. Adopt running VMs and preserve current component configuration, fault records, target identities, and original snapshots.

Rebuild process-local coordination and runtime services. Continue recorded work only when recovery is safe. Preserve ambiguous or partially completed work and report its state. Do not repeat destructive provisioning without a confirmed recovery path.

Do not replay fault presets, choose new random targets, or reset faults during reconciliation. A daemon restart must not automatically restart a guest that shut down. Keep physical host reboot and PSU power restoration policies separate.

## D172: Add fault clear without restoring component configuration

Recorded: 2026-12-20. Extends D120 with a separate record-closing operation.

Keep `mirage fault revert ID` to restore the captured pre-fault configuration. Preserve the accepted policy that restoration can overwrite later configuration changes.

Add `mirage fault clear ID`. Clear closes the active record without changing component configuration or undoing effects. The user remains responsible for repair. Mark the record cleared and keep it in history under `fault list --all`.

Clearing a record does not reset current component configuration during later reconciliation. A cleared flapping fault can leave the NIC configured to flap until explicitly changed.

## D173: Preserve BMC port assignments during binding conflicts

Recorded: 2026-12-20. Refines D055 and D163.

During initial allocation, skip ports already in use and try the next available port in the configured range.

After daemon restart, retain each server's saved port. If it is occupied, log an error and leave that BMC endpoint unavailable. Do not silently select another port or stop the VM. Report effective BMC availability and its error separately from configured BMC state.

Edited allocation ranges apply to new assignments. Do not renumber existing assignments solely because they fall outside the new range.

## D174: Select consistent JSON resource and fault output

Recorded: 2026-12-20. The user delegated the remaining output choices to favour good DX.

Use the contract in `json-output.md`. Keep snake_case field names, explicit unit suffixes, stable field types, resource arrays, and resource objects. Use UTC RFC 3339 timestamps and separate human names from instance identity.

Keep current component configuration separate from fault snapshots and applied changes. Report per-target progress and errors. Use fault states applying, active, reverting, reverted, cleared, and failed. Last operation distinguishes application failure from reversion failure.

Keep closed records in history. Retrying failed reversion restores targets that still require recovery. Do not restore untouched targets or repeat restoration for targets already reverted. Clearing closes a record without component changes. Revert on a cleared record returns CONFLICT.

Keep logs and events as JSON Lines. Default inspection to the last 100 retained records. Support `--tail N` and follow. Tail zero with follow emits new records only.

Keep the existing error envelope and exit codes under D168. Include known resource identities in accepted-operation timeout errors. Keep passwords out of ordinary results.

## D175: Bound managed log storage by size

Recorded: 2026-12-20.

Default to a host-wide maximum of 1 GiB of managed log data. Include daemon, provisioning, hypervisor, and event logs. Use `logs.max_gib` in host configuration, with a default value of 1.

Purge the oldest log data internally as needed. Do not depend on external logrotate.

Do not prune fault records, saved restoration configuration, counters, or resource metadata under the log size policy. Preserve the distinction between log retention and fault state.

## D176: Share a host public prefix pool across contexts

Recorded: 2026-12-20. Replaces per-context public prefix ownership in D100 and the public-prefix portion of D125.

Configure routed public prefixes once through host `network.public_ipv4_prefixes` and `network.public_ipv6_prefixes` arrays. Default both arrays to empty. Every context inherits the pool. Remove public prefix flags from context creation.

Keep private context L2 networks separate and non-overlapping. Validate CIDR syntax, address family, duplicate or overlapping entries within the shared pool, and overlap with private context subnets.

Validate managed public address inputs against the host pool. Leave individual public IP uniqueness to the application. A guest can claim an address or move it between servers without another Mirage claim command.

Host forwarding must discover or learn which context currently reaches a public destination. Do not implement this as identical prefix routes pointing at separate context interfaces. The exact routing and discovery mechanism remains deferred.

Duplicate claims can produce unstable or failed connectivity. Do not promise a fixed winner or reject guest claims through an ownership allocator. The application handles conflicts and recovery.

Linux documents proxy ARP and NDP facilities. RFC 4389 describes shared-prefix neighbour discovery across multiple links. These support feasibility analysis, not proof of the selected Mirage backend.

References: [Linux IP settings](https://docs.kernel.org/networking/ip-sysctl.html), [RFC 4389](https://www.rfc-editor.org/info/rfc4389/).

## D177: Clarify last-state recovery after complete PSU loss

Recorded: 2026-12-20. Clarifies the already selected last-state policy under D094 and idempotent power-off behaviour.

Preserve the actual server power state from before complete PSU loss. A previously running server starts when sufficient power returns. A server powered off before the loss remains off. Other faults can still prevent startup.

A CLI power-off request while the machine is already unpowered is a no-op. It does not replace the saved pre-loss state. Redfish cannot accept power commands while its endpoint is unavailable.

This follows the last-state AC recovery model documented by hardware vendors. Do not add another desired-power override for this case.

Reference: [HPE power restoration settings](https://servermanagementportal.ext.hpe.com/docs/redfishservices/ilos/ilo5/ilo5_273/ilo5_bios_resourcedefns273).

## D178: Clarify random fault eligibility and hardware identity

Recorded: 2026-12-20. Clarifies D115 and extends the existing replacement identity protection under D117.

Use operational state and preset preconditions to decide random target eligibility. A failure preset skips parts already failed. Do not use a reported-health override alone to decide eligibility. Exclude targets already carrying that same active preset. Return a clear error if too few eligible targets remain.

Keep faults bound to hardware instance identity. Replacement hardware gets a new instance ID even when it reuses a name or slot. Preserve identities for unchanged parts during topology edits.

Never apply an old snapshot to replacement hardware. Keep the original record until explicit clear, successful reversion, or owner deletion. Do not silently transfer or clear it when hardware changes.

For example, a fault on disk slot 1 with serial A cannot affect its replacement with serial B. Apply the same identity principle when topology edits replace a DIMM.

## D179: Keep command permissions simple for each server state

Recorded: 2026-12-20. Closes the remaining product decision. The user delegated this choice to keep the design simple.

Keep inspection available in every state. This includes list, show, logs, events, inventory, fault inspection, and BMC credentials. Return retained data with unavailable values identified. Do not claim that saved data proves current runtime state. Serial console access requires a running VM.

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
