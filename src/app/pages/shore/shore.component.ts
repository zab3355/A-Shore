import { Component, OnInit, ViewChild, ViewContainerRef, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ConstantsService } from 'src/app/services/constants.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-shore',
  templateUrl: './shore.component.html',
  styleUrls: ['./shore.component.scss']
})
export class ShoreComponent implements OnInit {

  constructor(private router: Router,
              private toastr: ToastrService) { }

  @ViewChild('modalHolder', { read: ViewContainerRef, static: false }) modalHolder;

  ngOnInit(): void {

  }

  viewBottle(){
    this.router.navigateByUrl('/bottle-view');
  }

  createBottle(){
    this.router.navigateByUrl('/bottle-create');
  }

  settingsEvent() {
    this.router.navigateByUrl('/settings');
  }
}
