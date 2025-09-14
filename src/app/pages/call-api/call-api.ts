// call-api.ts

import { Component, OnInit } from '@angular/core'; // ใช้สร้าง Component และ lifecycle hook ngOnInit
import { CommonModule } from '@angular/common'; // import ฟังก์ชันพื้นฐานของ Angular
import { HttpClient, HttpClientModule } from '@angular/common/http'; // สำหรับเรียก REST API
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms'; // สำหรับจัดการฟอร์มและ validation
import { lastValueFrom } from 'rxjs'; // แปลง Observable → Promise เพื่อใช้ async/await

// Angular Material Modules
import { MatButtonModule } from '@angular/material/button'; // ปุ่ม
import { MatFormFieldModule } from '@angular/material/form-field'; // ฟอร์ม field
import { MatInputModule } from '@angular/material/input'; // input box
import { MatCardModule } from '@angular/material/card'; // card UI
import { MatIconModule } from '@angular/material/icon'; // icon
import { MatSelectModule } from '@angular/material/select'; // select dropdown
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar'; // popup แจ้งเตือน

// Models (กำหนดโครงสร้างข้อมูล)
export interface Trip {
  idx: number; // id ของ trip
  name: string; // ชื่อทริป
  country: string; // ประเทศ
  destinationid: number; // id ของจุดหมาย
  coverimage: string; // url รูปภาพ
  detail: string; // รายละเอียด
  price: number; // ราคา
  duration: number; // ระยะเวลา
  destination_zone: string; // zone เช่น เอเชีย ยุโรป
}
export interface Destination {
  idx: number; // id ของปลายทาง
  zone: string; // โซน/ทวีป
}

@Component({
  selector: 'app-call-api', // ใช้ <app-call-api> ใน html
  standalone: true, // component แบบ standalone
  imports: [
    CommonModule,
    HttpClientModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatCardModule,
    MatIconModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  templateUrl: './call-api.html', // ไฟล์ template
  styleUrls: ['./call-api.scss'], // ไฟล์ css
})
export class CallApi implements OnInit {
  private apiUrl = 'http://localhost:3000/trip'; // url ของ API

  currentView: 'list' | 'details' | 'form' = 'list'; // ตัวแปรบอกว่าหน้าไหนกำลังแสดง
  isEditing = false; // ไว้เช็คว่าอยู่โหมดแก้ไขหรือไม่

  trips: Trip[] = []; // รายการ trip ทั้งหมด
  allTripsCache: Trip[] = []; // สำรองข้อมูล trip ทั้งหมด
  selectedTrip: Trip | null = null; // trip ที่ถูกเลือกเพื่อแสดงรายละเอียด
  allCountries: string[] = []; // เก็บประเทศทั้งหมด (ใช้ filter)
  allDestinations: Destination[] = []; // เก็บข้อมูลจุดหมายทั้งหมด

  tripForm: FormGroup; // ฟอร์มสำหรับ add/edit trip

  constructor(
    private http: HttpClient, // service สำหรับยิง API
    private fb: FormBuilder, // ตัวช่วยสร้างฟอร์ม
    private snackBar: MatSnackBar // popup แจ้งเตือน
  ) {
    this.tripForm = this.fb.group({
      name: ['', Validators.required], // ต้องกรอก
      country: ['', Validators.required], // ต้องกรอก
      destinationid: [null, Validators.required], // ต้องกรอก
      coverimage: ['', Validators.required], // ต้องกรอก
      detail: ['', Validators.required], // ต้องกรอก
      price: [0, [Validators.required, Validators.min(1)]], // ต้องกรอกและมากกว่า 0
      duration: [1], // ค่า default = 1
    });
  }

  ngOnInit(): void {
    this.fetchAllTrips(); // โหลด trip ทั้งหมดตอนเริ่ม
    this.fetchDestinations(); // โหลด destinations
  }

  async fetchAllTrips(): Promise<void> {
    try {
      const data = await lastValueFrom(this.http.get<Trip[]>(this.apiUrl)); // ยิง API trip ทั้งหมด
      this.allTripsCache = data; // เก็บ cache
      this.trips = [...this.allTripsCache]; // ก๊อปมาแสดง
      this.allCountries = [...new Set(data.map((t) => t.country))].sort(); // ดึงรายชื่อประเทศไม่ซ้ำ
    } catch (error) {
      this.showError('ไม่สามารถโหลดข้อมูลสถานที่ได้');
    }
  }
  async fetchDestinations(): Promise<void> {
    try {
      this.allDestinations = await lastValueFrom(
        this.http.get<Destination[]>(`${this.apiUrl}/destinations`)
      ); // ยิง API /trip/destinations
    } catch (error) {
      this.showError('ไม่สามารถโหลดข้อมูลทวีปได้');
    }
  }
  async searchById(id: string): Promise<void> {
    if (!id) return; // ถ้า id ว่าง ไม่ทำอะไร
    try {
      const data = await lastValueFrom(
        this.http.get<Trip>(`${this.apiUrl}/${id}`)
      );
      this.trips = [data]; // แสดงผลลัพธ์เดียว
    } catch (error) {
      this.trips = [];
      this.showError('ไม่พบสถานที่ตาม ID ที่ระบุ');
    }
  }
  async searchByName(name: string): Promise<void> {
    if (!name.trim()) return; // ถ้าไม่มีค่าไม่ทำงาน
    try {
      const data = await lastValueFrom(
        this.http.get<Trip[]>(`${this.apiUrl}/search/fields?name=${name}`)
      );
      this.trips = data;
    } catch (error) {
      this.trips = [];
      this.showError('ไม่พบสถานที่ตามชื่อที่ระบุ');
    }
  }
  searchByCountry(country: string): void {
    if (!country) {
      this.trips = [...this.allTripsCache]; // คืนค่าเต็มถ้าไม่เลือกประเทศ
      return;
    }
    this.trips = this.allTripsCache.filter((trip) => trip.country === country); // filter ตามประเทศ
  }
  backToList(): void {
    this.currentView = 'list'; // กลับไปหน้า list
    this.selectedTrip = null;
    this.isEditing = false;
    this.tripForm.reset(); // เคลียร์ฟอร์ม
  }
  showDetails(trip: Trip): void {
    this.selectedTrip = trip; // เก็บ trip ที่เลือก
    this.currentView = 'details'; // ไปหน้า details
  }
  showAddForm(): void {
    this.isEditing = false; // เป็นโหมดเพิ่ม
    this.tripForm.reset({ duration: 1 }); // เคลียร์ฟอร์ม + set duration = 1
    this.currentView = 'form'; // ไปหน้า form
  }

  /**
   * ฟังก์ชันนี้จะยิง API เพื่อดึงข้อมูลที่สมบูรณ์ (รวม destinationid) มาใหม่ทุกครั้งที่กดแก้ไข
   */
  async showEditForm(trip: Trip): Promise<void> {
    try {
      console.log('กำลังโหลดข้อมูลสำหรับแก้ไข ID:', trip.idx);
      const fullTripData = await lastValueFrom(
        this.http.get<Trip>(`${this.apiUrl}/${trip.idx}`)
      );
      console.log('ข้อมูลที่ได้รับจาก Server:', fullTripData);

      this.isEditing = true; // ตั้งค่าโหมดแก้ไข
      this.selectedTrip = fullTripData; // เก็บข้อมูล trip ที่ดึงมา
      this.tripForm.patchValue(fullTripData); // อัปเดตค่าในฟอร์ม
      this.currentView = 'form'; // ไปหน้า form
    } catch (error) {
      console.error('เกิดข้อผิดพลาดตอนโหลดข้อมูลแก้ไข:', error);
      this.showError('ไม่สามารถโหลดข้อมูลสำหรับแก้ไขได้');
    }
  }

  async handleFormSubmit(): Promise<void> {
    if (this.tripForm.invalid) {
      this.showError('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    if (this.isEditing) {
      await this.updateTrip(); // ถ้าโหมดแก้ไข → update
    } else {
      await this.createTrip(); // ถ้าโหมดเพิ่ม → create
    }
  }

  //เพิ่มข้อมูล
  private async createTrip(): Promise<void> {
    try {
      const formData = this.tripForm.value;
      await lastValueFrom(this.http.post(this.apiUrl, formData)); // ยิง POST /trip
      this.showSuccess('เพิ่มสถานที่ใหม่สำเร็จ');
      this.fetchAllTrips(); // โหลดใหม่
      this.backToList(); // กลับหน้า list
    } catch (error) {
      this.showError('เกิดข้อผิดพลาดในการเพิ่มข้อมูล');
    }
  }

  //แก้ไขข้อมูล
  private async updateTrip(): Promise<void> {
    if (!this.selectedTrip) return; // ถ้าไม่มี trip ที่เลือก ไม่ทำงาน
    try {
      const formData = this.tripForm.value;
      await lastValueFrom(
        this.http.put(`${this.apiUrl}/${this.selectedTrip.idx}`, formData) // PUT /trip/:id
      );
      this.showSuccess('แก้ไขข้อมูลสำเร็จ!');
      this.fetchAllTrips(); // โหลดใหม่
      this.backToList(); // กลับหน้า list
    } catch (error) {
      this.showError('เกิดข้อผิดพลาดในการแก้ไขข้อมูล');
    }
  }

  //ลบข้อมูล
  async confirmDelete(id: number): Promise<void> {
    const confirmation = window.confirm(
      'คุณต้องการลบข้อมูลสถานที่นี้ใช่หรือไม่?'
    );
    if (confirmation) {
      try {
        await lastValueFrom(this.http.delete(`${this.apiUrl}/${id}`)); // DELETE /trip/:id
        this.showSuccess('ลบข้อมูลสำเร็จ');
        this.fetchAllTrips(); // โหลดใหม่
      } catch (error) {
        this.showError('เกิดข้อผิดพลาดในการลบข้อมูล');
      }
    }
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'ปิด', {
      duration: 3000,
      panelClass: 'success-snackbar', // class css สำหรับ success
    });
  }
  private showError(message: string): void {
    this.snackBar.open(message, 'ปิด', {
      duration: 3000,
      panelClass: 'error-snackbar', // class css สำหรับ error
    });
  }
}
