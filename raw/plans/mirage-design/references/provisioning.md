# Mirage provisioning design

Use a temporary Ubuntu installation boot with Curtin.

This is a design document. No provisioner has been implemented or tested.

## Responsibility

Mirage creates the virtual hardware and coordinates installation through go-libvirt. Curtin prepares the disks and installs Ubuntu inside the virtual machine.

The application receives a minimally configured server. It checks guest readiness and installs its own software.

## Inputs

- Declared CPU, RAM, NUMA, DIMM, NIC, and disk configuration.
- Official Ubuntu release and optional kernel override.
- Explicit partition schema or the agreed default EFI and ext4 root layout.
- Generated hostname, mandatory root password, and network configuration.
- Optional user cloud-init from a file or base64 content.

## Creation flow

1. Validate managed inputs and reserve the required resources.
2. Create final qcow2 disks with permanent serials and attachment slots.
3. Attach a temporary Ubuntu boot disk with Mirage-controlled installer configuration.
4. Boot the VM into that temporary environment. Keep server status `creating`.
5. Run Curtin against the final disks and deploy the selected official Ubuntu root filesystem.
6. Prepare boot configuration, stop the installer, remove temporary disks, and start the installed guest.

Report creation success after final VM startup. Do not wait for final guest cloud-init, SSH, or ping.

## Storage translation

Keep the public schema unchanged: `disks`, `raids`, and `filesystems`. Translate it into Curtin configuration internally.

Resolve schema paths such as `/dev/sda` to the final disk's serial. The temporary boot disk can change installer device enumeration. Do not infer installation targets from the installer's `/dev/sdX` order.

Use an explicit target list. Exclude temporary boot and configuration disks. Do not use installer options that consume every visible disk.

Preserve raw partitions without formatting or mounting them. Keep declared disks outside the custom layout blank.

## Installed guest preparation

Before the first normal boot:

- Deploy the official Ubuntu root filesystem.
- Install the chosen kernel and required modules.
- Install packages needed for the selected storage layout, including MD RAID support when used.
- Generate filesystem and RAID configuration using stable identifiers.
- Generate the initramfs and bootloader configuration.
- Install UEFI boot support on each intended boot disk.
- Set the root password and initial hostname.
- Prepare the serial console and final cloud-init data.

Keep the final disk controller placement and UEFI variable store stable between installation and normal boot.

The installer uses Mirage-controlled configuration. Do not execute user-supplied guest setup in the installer. User cloud-init runs in the installed OS under the agreed user-responsibility policy.

## Completion and failure

Require an explicit successful installer result. A VM stopping by itself is not proof of successful installation.

Copy provisioning logs into the server's state folder. Keep passwords out of operation logs.

After success, remove temporary installation resources. Keep final disks, server metadata, image provenance, and the installed kernel version.

After failure, preserve partial resources and errors for inspection. Do not automatically replay partitioning or retry installation. `server delete` performs cleanup.

Reattach control to an installer that is still running after a Mirage daemon restart. Treat an interrupted installation without a confirmed result as incomplete. Do not boot a partly installed disk as a completed server.

Disk replacement never runs this installation flow. Replacements stay blank and guest software owns repair.

## Checks required during implementation

- Default single-disk installation boots on both supported Ubuntu releases.
- Root RAID boots with each intended boot disk absent in turn.
- Missing EFI mounts do not prevent the intended degraded boot.
- Raw partitions remain unformatted and disks outside the layout remain blank.
- The selected kernel is installed and selected by the boot configuration.
- Temporary installer device names cannot redirect writes to the wrong disk.
- Final user cloud-init has not already run inside the temporary environment.
- Failure and restart paths preserve accurate status and permit complete cleanup.

These checks define the required result. They have not been run.

## Sources

- [Curtin overview](https://curtin.readthedocs.io/en/latest/topics/overview.html).
- [Curtin storage configuration](https://curtin.readthedocs.io/en/latest/topics/storage.html).
- [Curtin OS and boot hooks](https://curtin.readthedocs.io/en/latest/topics/curthooks.html).
- [Official Ubuntu image artifacts](https://ubuntu.com/docs/public-images/public-images-reference/artifacts/).
