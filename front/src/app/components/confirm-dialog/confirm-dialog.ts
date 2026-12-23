import { Component, effect, ElementRef, inject, input, output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly open = input.required<boolean>();
  readonly confirmLabel = input('Delete');
  readonly cancelLabel = input('Cancel');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @ViewChild('dialogEl') readonly dialogEl?: ElementRef<HTMLDialogElement>;

  constructor() {
    effect(() => {
      const open = this.open();
      const dialog = this.dialogEl?.nativeElement;
      if (!dialog) return;
      if (open) {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.close();
      }
    });
  }

  confirm(): void {
    this.confirmed.emit();
  }

  closeDialog(): void {
    this.cancelled.emit();
  }
}
