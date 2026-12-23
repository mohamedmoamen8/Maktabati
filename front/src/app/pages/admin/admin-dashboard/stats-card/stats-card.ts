import { Component, input } from '@angular/core';

interface StatItem {
  icon: string;
  label: string;
  value: number | string;
}

@Component({
  selector: 'app-stats-card',
  standalone: true,
  imports: [],
  templateUrl: './stats-card.html',
  styleUrl: './stats-card.css',
})
export class StatsCard {
  readonly items = input.required<StatItem[]>();
}
