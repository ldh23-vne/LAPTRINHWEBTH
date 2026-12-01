# BÀI TẬP LỚN – LẬP TRÌNH WEB

**Đề tài:** Xây dựng hạ tầng máy chủ, triển khai đa tên miền (Multi-domain Hosting) và tích hợp dịch vụ API

---

## THÔNG TIN SINH VIÊN THỰC HIỆN

| Thông tin | Nội dung |
|---|---|
| **Họ và tên** | Lù Đình Hưng |
| **Mã sinh viên** | K235480106033 |
| **Lớp** | K59.KTP |
| **Học phần** | Lập trình web |
| **Tên dự án** | BTL_Web_LuDinhHung_K235480106033 |
| **Tên miền** | dinhhungtnut.id.vn |
| **Môi trường ảo hóa** | VMware Workstation + Ubuntu Server (Linux) |
| **Các tên miền phụ sử dụng** | web1.dinhhungtnut.id.vn, web2.dinhhungtnut.id.vn, api.dinhhungtnut.id.vn |

---


## TỔNG QUAN VÀ MÔ HÌNH HỆ THỐNG

###  Mục tiêu

Bài tập lớn gồm hai phần nối tiếp nhau:

- **Bài tập 1:** Dựng máy chủ Linux trên VMware, cài Docker và Docker Compose, chạy đồng thời 5 dịch vụ (nginx, nodered, mariadb, phpmyadmin, cloudflared), cấu hình Nginx chạy độc lập 02 website cho 02 tên miền phụ và công khai ra Internet bằng Cloudflare Tunnel.

- **Bài tập 2:** Kế thừa hạ tầng Bài 1, dùng Node-RED xây dựng RESTful API trả về JSON, dùng Nginx `proxy_pass` định tuyến API, dùng JavaScript `fetch` trên trang HTML để gọi API và hiển thị kết quả.

### Mô hình hệ thống

```text
 Người dùng (trình duyệt, HTTPS)
        │
        ▼
 Cloudflare (DNS + SSL)  ── web1 / web2 / api . dinhhungtnut.id.vn
        │  (Cloudflare Tunnel – kết nối đi ra từ máy chủ, không cần mở port)
        ▼
 ┌────────────── VMware: Ubuntu Server ───────────────────────┐
 │  Docker Compose (mạng nội bộ: web-net)                     │
 │                                                            │
 │  cloudflared ──► nginx:80 ──┬─ web1.…  → /html/web1        │
 │                             ├─ web2.…  → /html/web2        │
 │                             └─ api.…   → /html/bai2        │
 │                                  └─ /api/ ──► nodered:1880 │
 │                                                            │
 │  mariadb:3306  ◄── phpmyadmin:80 (cổng 8081 trên máy ảo)   │
 │  nodered:1880 (trình soạn thảo, cổng 1880 trên máy ảo)     │
 └────────────────────────────────────────────────────────────┘
```

### Bảng tên miền và dịch vụ

| Tên miền / Cổng | Dịch vụ phục vụ | Bài tập |
|---|---|---|
| web1.dinhhungtnut.id.vn | Website 1 (tĩnh) – Nginx | Bài 1 |
| web2.dinhhungtnut.id.vn | Website 2 (tĩnh) – Nginx | Bài 1 |
| api.dinhhungtnut.id.vn | Trang giao diện gọi API + đường dẫn `/api/` chuyển tới Node-RED | Bài 2 |
| IP-máy-ảo:1880 | Trình soạn thảo Node-RED (chỉ truy cập nội bộ) | Bài 1, 2 |
| IP-máy-ảo:8081 | phpMyAdmin (chỉ truy cập nội bộ) | Bài 1 |


# BÀI TẬP 1 – XÂY DỰNG HẠ TẦNG MÁY CHỦ VÀ TRIỂN KHAI ĐA TÊN MIỀN

## PHẦN A. THIẾT LẬP MÔI TRƯỜNG HỆ ĐIỀU HÀNH (VMWARE + LINUX)

### Bước 1.1. Cài đặt VMware Workstation

**Mục đích:** Tạo nền tảng ảo hóa để chạy hệ điều hành Linux.

**Thực hiện:**

1. Tải VMware Workstation Pro (bản miễn phí cho cá nhân) hoặc VMware Workstation Player từ trang chủ của Broadcom/VMware.

2. Chạy file cài đặt, chọn **Next → Accept → Install → Finish**.

3. Khởi động lại máy nếu được yêu cầu.

4. Mở VMware Workstation, vào **Help → About VMware Workstation** để xác nhận phiên bản.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/9348c11e-2fac-4c3d-933d-f4228c24c18e" />

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/364ce369-3c92-4dec-9553-0a3d49367387" />

 Giao diện VMware Workstation và hộp thoại About hiển thị phiên bản đã cài 
 
### Bước 1.2. Tải bộ cài Ubuntu Server

**Mục đích:** Chuẩn bị file ISO của hệ điều hành Linux.

**Thực hiện:**

1. Truy cập trang chủ Ubuntu, tải **Ubuntu Server 24.04 LTS** (file `.iso`).

2. Lưu file ISO vào thư mục dễ nhớ, ví dụ `D:\ISO\ubuntu-24.04-live-server-amd64.iso`.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/e781a143-0c79-4a2c-ba6b-cdba42506d9d" />


### Bước 1.3. Tạo máy ảo mới trong VMware

**Thực hiện:**

1. Trong VMware chọn **File → New Virtual Machine → Custom (advanced)** → **Next**.

2. Chọn **Installer disc image file (iso)** → **Browse** tới file ISO Ubuntu Server → **Next**.

3. Đặt tên máy ảo: `Ubuntu_LuDinhHung_K235480106033` và chọn thư mục lưu (ví dụ `D:\VM\`).

4. Cấu hình phần cứng khuyến nghị:

   - Processors: **2 CPU**

   - Memory: **4096 MB (4 GB)** (tối thiểu 2 GB)

   - Network: **NAT**

   - Disk: **40 GB**, chọn *Store virtual disk as a single file*

5. Nhấn **Finish** và kiểm tra lại bảng tổng hợp cấu hình.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/36f96499-7406-4600-8b72-3e7421dc251d" />

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/3cb6ad99-a1ad-4362-b2d4-10c443fec31f" />

*Tổng hợp cấu hình máy ảo trước khi bấm Finish.*



### Bước 1.4. Cài đặt Ubuntu Server trên máy ảo

**Thực hiện:**

1. Bấm **Power on this virtual machine**, chọn **Try or Install Ubuntu Server**.

2. Chọn ngôn ngữ **English**, bàn phím **English (US)**.

3. Chọn loại cài đặt **Ubuntu Server** (bản đầy đủ).


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/b1a8a9d6-4225-4405-92de-8a66e1092b28" />


4. Cấu hình mạng: để mặc định (DHCP) và ghi nhớ địa chỉ IP nhận được.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/1dc21bca-47d4-4c5e-a976-11a5bd8280ce" />



5. Phần Storage: chọn **Use an entire disk** (mặc định) → **Done → Continue**.


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/0837f668-9f3a-4699-943b-b53a565afb32" />



6. Phần Profile setup:

   - Your name: `Lu Dinh Hung`

   - Your server's name: `hung-k235480106033`

   - Username: `hung`

   - Password: tự đặt (ghi nhớ để đăng nhập)


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/94959f51-ef90-4a42-879b-7a9c6f411205" />


7. Phần SSH: tích chọn **Install OpenSSH server** để có thể điều khiển máy ảo bằng Windows Terminal.



<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/6c560210-83c7-4c63-9fc8-3c460b9cfd82" />


8. Bỏ qua phần chọn Featured Server Snaps (không chọn gì) → **Done**, chờ cài đặt xong → chọn **Reboot Now**.


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/5024306c-a940-41d9-95a5-1285b79855a0" />


9. Đăng nhập bằng tài khoản `hung` và kiểm tra thông tin hệ thống:

```bash
lsb_release -a
uname -a
hostnamectl
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/912de5e3-2c02-4c9a-af0e-17eb5b289da8" />


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/1260a30e-2875-43db-bcee-36a87cb1ab6c" />

*Đăng nhập thành công*

### Bước 1.5. Cập nhật hệ thống và xác định địa chỉ IP

**Thực hiện:**

1. Cập nhật danh sách gói và nâng cấp hệ thống:

```bash
sudo apt update
sudo apt upgrade -y
```

2. Xem địa chỉ IP của máy ảo:

```bash
ip a
```


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/4cf0117c-9a2b-4d84-9134-68069a219b58" />


3. Mở **Windows Terminal / PowerShell** trên máy thật và kết nối SSH:

```powershell
ssh hung@IP-VM
```


<img width="1917" height="1079" alt="image" src="https://github.com/user-attachments/assets/148e6142-9190-42ef-9fab-0438d641adcc" />


*Kết nối SSH từ Windows tới máy ảo thành công.*

## PHẦN B. CÀI ĐẶT DOCKER VÀ DOCKER COMPOSE

### Bước 1.6. Cài đặt Docker Engine và Docker Compose plugin

**Thực hiện:** chạy lần lượt các lệnh sau (theo hướng dẫn chính thức của Docker).

1. Cài các gói phụ trợ và thêm khóa GPG:

```bash
sudo apt install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```
<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/0aba4fd9-5021-41f1-860d-ddc362b6555c" />


2. Thêm kho lưu trữ của Docker:

```bash
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/69655689-1860-4acb-b542-045a3f79bcca" />

Kết quả thêm kho lưu trữ Docker và `apt update` thành công

3. Cài Docker Engine, Docker CLI, Buildx và Docker Compose:

```bash
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/a522d6c4-4764-4c2f-b95d-c886838651cb" />


* Quá trình cài đặt các gói Docker hoàn tất.*

4. Bật dịch vụ Docker chạy cùng hệ thống và cho phép user `hung` dùng Docker không cần `sudo`:

```bash
sudo systemctl enable --now docker
sudo usermod -aG docker $USER
newgrp docker
```

5. Kiểm tra phiên bản và chạy thử container:

```bash
docker --version
docker compose version
sudo systemctl status docker --no-pager
docker run hello-world
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/9042dc1d-ae14-44c3-a8e9-5f5b79989332" />

Kết quả `docker --version`, `docker compose version`, trạng thái dịch vụ Docker là `active (running)`.



## PHẦN C. ĐĂNG KÝ TÊN MIỀN VÀ TẠO CLOUDFLARE TUNNEL

### Bước 1.7. Đưa tên miền `dinhhungtnut.id.vn` về Cloudflare

**Thực hiện:**

1. Đăng ký/đăng nhập tài khoản tại **dash.cloudflare.com**.

2. Chọn **Add a domain** (hoặc *Onboard a domain*) → nhập `dinhhungtnut.id.vn` → chọn gói **Free** → **Continue**.

3. Cloudflare hiển thị 02 **nameserver** (dạng `xxx.ns.cloudflare.com`). Ghi lại hai nameserver này.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/add90c12-e9f7-4ceb-97d2-37e9e21ad7a7" />


4. Đăng nhập trang quản trị của **nhà cung cấp tên miền** (nơi đã đăng ký `dinhhungtnut.id.vn`), vào mục quản lý **DNS / Nameserver** và thay bằng 02 nameserver của Cloudflare.

5. Quay lại Cloudflare, bấm **Check nameservers now** và chờ trạng thái chuyển thành **Active** (có thể mất từ vài phút đến vài giờ).

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/c2bf4e2c-8172-48bb-bbb0-62e11eee37e7" />


Tên miền ở trạng thái **Active** trên Cloudflare.*

### Bước 1.8. Tạo Cloudflare Tunnel và lấy token

**Thực hiện:**

1. Trong Cloudflare vào **Zero Trust** (Cloudflare có thể yêu cầu tạo team name và xác minh phương thức thanh toán để kích hoạt gói Free) → **Networks → Tunnels** → **Create a tunnel**.

2. Chọn loại **Cloudflared** → đặt tên tunnel: `tunnel-k235480106033` → **Save tunnel**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/596dcda1-4ac6-4c9a-ae92-a2ee140d6a4a" />

3. Ở bước chọn môi trường, chọn **Docker**. Cloudflare hiển thị lệnh dạng `docker run cloudflare/cloudflared:latest tunnel --no-autoupdate run --token eyJh...`. Chỉ **sao chép phần token** (chuỗi dài sau `--token`).

 
 Trang tạo tunnel `tunnel-k235480106033`, bước chọn môi trường Docker.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/f6414054-5c0f-418a-8d0e-7776d22f937f" />


4. Chuyển sang tab **Public Hostname** (hoặc **Published application routes**) và thêm lần lượt 02 tên miền phụ cho Bài 1:


| Subdomain | Domain | Type | URL |
|---|---|---|---|
| web1 | dinhhungtnut.id.vn | HTTP | nginx:80 |
| web2 | dinhhungtnut.id.vn | HTTP | nginx:80 |



*Cấu hình Public Hostname cho `web1.dinhhungtnut.id.vn` trỏ tới `http://nginx:80`.*

<img width="1911" height="1078" alt="image" src="https://github.com/user-attachments/assets/ac70967a-2018-4dac-969d-ae40b95475a8" />

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/d9cf5fa0-b562-4794-8c07-af3569528059" />


<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/fbd04c72-33a4-4793-bbab-88b76e64312a" />

*Danh sách Public Hostname gồm `web1` và `web2` của tunnel (Cloudflare tự tạo bản ghi DNS CNAME tương ứng).*



## PHẦN D. TẠO CẤU TRÚC DỰ ÁN VÀ TỆP CẤU HÌNH

### Bước 1.9. Tạo thư mục dự án (có họ tên và mã sinh viên)

**Thực hiện:**

```bash
cd ~
mkdir -p BTL_Web_LuDinhHung_K235480106033
cd BTL_Web_LuDinhHung_K235480106033
mkdir -p nginx/conf.d nginx/html/web1 nginx/html/web2 nginx/html/bai2
mkdir -p nodered/data mariadb/data images
sudo chown -R 1000:1000 nodered/data
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/a7a6d0af-9c68-4b04-b2bc-49fb86cb2e97" />

Giải thích: container Node-RED chạy bằng user có UID 1000 nên thư mục `nodered/data` phải thuộc UID 1000, nếu không Node-RED sẽ báo lỗi `EACCES: permission denied` khi ghi dữ liệu.

Kiểm tra cấu trúc thư mục:

```bash
sudo apt install -y tree
tree -L 3
```
<img width="1918" height="1079" alt="image" src="https://github.com/user-attachments/assets/f013c304-d395-43ee-982c-a130f53d4d9f" />


Cấu trúc dự án sau khi hoàn thành:

```text
BTL_Web_LuDinhHung_K235480106033/
├── docker-compose.yml
├── README.md
├── images/               (ảnh minh chứng)
├── mariadb/data/         (dữ liệu CSDL)
├── nginx/
│   ├── conf.d/default.conf
│   └── html/
│       ├── web1/index.html
│       ├── web2/index.html
│       └── bai2/index.html
└── nodered/
    ├── data/             (dữ liệu Node-RED)
    └── flows_export.json (flow API xuất ra để nộp)
```


### Bước 1.10. Viết tệp `docker-compose.yml`

**Mục đích:** Khai báo và chạy đồng thời 5 dịch vụ: `nginx`, `nodered`, `mariadb`, `phpmyadmin`, `cloudflared`.

```bash
nano docker-compose.yml
```

```yaml

services:
  nginx:
    image: nginx:1.27-alpine
    container_name: nginx_k235480106033
    restart: unless-stopped
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./nginx/html:/usr/share/nginx/html:ro
    depends_on:
      - nodered
      - phpmyadmin
    networks:
      - web-net

  nodered:
    image: nodered/node-red:latest
    container_name: nodered_k235480106033
    restart: unless-stopped
    environment:
      TZ: Asia/Ho_Chi_Minh
    ports:
      - "1880:1880"
    volumes:
      - ./nodered/data:/data
    networks:
      - web-net

  mariadb:
    image: mariadb:11
    container_name: mariadb_k235480106033
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: "hung"
      MARIADB_DATABASE: "mydatabase"
      MARIADB_USER: "myuser"
      MARIADB_PASSWORD: "hung"
      TZ: Asia/Ho_Chi_Minh
    volumes:
      - ./mariadb/data:/var/lib/mysql
    networks:
      - web-net

  phpmyadmin:
    image: phpmyadmin:latest
    container_name: phpmyadmin_k235480106033
    restart: unless-stopped
    environment:
      PMA_HOST: mariadb
      PMA_PORT: 3306
    ports:
      - "8081:80"
    depends_on:
      - mariadb
    networks:
      - web-net

  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: cloudflared_k235480106033
    restart: unless-stopped
    command:
      - tunnel
      - --no-autoupdate
      - run
      - --token
      - "eyJhIjoiMzE2OWZlNWIxZmU2N2E4YmQ5Mzk4NzdlNTI4MTc0ZmMiLCJ0IjoiNmViNTdkYmQtZmY1OS00MTgzLThkNmUtY2E2ZjA4Yjg3YjU2IiwicyI6Ik9XTTRPV0ppT0dNdE5HSTNZUzAwWVRCbUxUaGtOekV0WmpBM056RTVaakF6WXpJMSJ9"
    depends_on:
      - nginx
    networks:
      - web-net

networks:
  web-net:
    driver: bridge

```

<img width="1913" height="1079" alt="image" src="https://github.com/user-attachments/assets/d8fc33f4-a548-4de1-b316-0a9b9611fa98" />


**Giải thích các thành phần chính:**

- `nginx`: web server phục vụ website tĩnh và làm reverse proxy; mount thư mục cấu hình và thư mục website vào container.

- `nodered`: nền tảng lập trình luồng dùng làm Backend API ở Bài 2; mở cổng 1880 để vào trình soạn thảo.

- `mariadb`: hệ quản trị CSDL; dữ liệu lưu bền vững ở `./mariadb/data`.

- `phpmyadmin`: giao diện quản trị MariaDB, kết nối tới dịch vụ `mariadb` qua `PMA_HOST`.

- `cloudflared`: tạo đường hầm đưa website ra Internet bằng tên miền thật; nhận token từ biến `TUNNEL_TOKEN`.

- `networks: web-net`: các container cùng mạng nên gọi nhau bằng tên dịch vụ (`nginx`, `nodered`, `mariadb`...).



### Bước 1.11. Cấu hình Nginx (Virtual Host cho 02 tên miền)

**Mục đích:** Nginx đọc tên miền trong header `Host` của yêu cầu để quyết định phục vụ website nào – đây là cơ chế **Virtual Host (server block)**.

```bash
nano nginx/conf.d/default.conf
```

```nginx
# ==== Website 1: web1.dinhhungtnut.id.vn ====
server {
    listen 80;
    server_name web1.dinhhungtnut.id.vn;

    root /usr/share/nginx/html/web1;
    index index.html;

    access_log /var/log/nginx/web1.access.log;
    error_log  /var/log/nginx/web1.error.log;

    location / {
        try_files $uri $uri/ =404;
    }
}

# ==== Website 2: web2.dinhhungtnut.id.vn ====
server {
    listen 80;
    server_name web2.dinhhungtnut.id.vn;

    root /usr/share/nginx/html/web2;
    index index.html;

    access_log /var/log/nginx/web2.access.log;
    error_log  /var/log/nginx/web2.error.log;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/1ea2af71-faa8-4609-87db-8b88cb3f2e9f" />

 Nội dung tệp `nginx/conf.d/default.conf` với 02 server block `web1` và `web2`.

### Bước 1.12. Tạo mã nguồn 02 website (hiển thị thông tin sinh viên)

**Website 1** – `nginx/html/web1/index.html`:

```bash
nano nginx/html/web1/index.html
```

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Website 1 - Lù Đình Hưng - K235480106033</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #e8f1ff; color: #12263f;
           min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .card { background: #fff; width: min(560px, 92vw); padding: 32px; border-radius: 14px;
            box-shadow: 0 8px 28px rgba(0,0,0,.15); border-top: 8px solid #1f6feb; }
    h1 { margin: 0 0 6px; color: #1f6feb; font-size: 26px; }
    h2 { margin: 0 0 20px; font-weight: normal; font-size: 16px; color: #5b6b7f; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 10px 6px; border-bottom: 1px solid #e3e9f2; }
    td:first-child { width: 38%; font-weight: bold; }
    footer { margin-top: 18px; font-size: 13px; color: #5b6b7f; }
  </style>
</head>
<body>
  <div class="card">
    <h1>WEBSITE 1 – BÀI TẬP LỚN</h1>
    <h2>Triển khai đa tên miền với Nginx + Docker + Cloudflare Tunnel</h2>
    <table>
      <tr><td>Họ và tên</td><td>Lù Đình Hưng</td></tr>
      <tr><td>Mã sinh viên</td><td>K235480106033</td></tr>
      <tr><td>Lớp</td><td>K59.KTP</td></tr>
      <tr><td>Học phần</td><td>Lập trình web</td></tr>
      <tr><td>Tên miền</td><td>web1.dinhhungtnut.id.vn</td></tr>
    </table>
    <footer>Phục vụ bởi container Nginx trong Docker Compose.</footer>
  </div>
</body>
</html>
```

**Website 2** – `nginx/html/web2/index.html` (giao diện khác để phân biệt rõ với Website 1):

```bash
nano nginx/html/web2/index.html
```

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Website 2 - Lù Đình Hưng - K235480106033</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #fff1e6; color: #3b1f0a;
           min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .card { background: #fff; width: min(560px, 92vw); padding: 32px; border-radius: 14px;
            box-shadow: 0 8px 28px rgba(0,0,0,.15); border-top: 8px solid #e8590c; }
    h1 { margin: 0 0 6px; color: #e8590c; font-size: 26px; }
    h2 { margin: 0 0 20px; font-weight: normal; font-size: 16px; color: #7a5a44; }
    ul { padding-left: 20px; line-height: 1.9; }
    .info { background: #fff4ec; padding: 12px 16px; border-radius: 8px; margin-bottom: 14px; }
    footer { margin-top: 18px; font-size: 13px; color: #7a5a44; }
  </style>
</head>
<body>
  <div class="card">
    <h1>WEBSITE 2 – BÀI TẬP LỚN</h1>
    <h2>Website thứ hai chạy độc lập trên cùng một máy chủ</h2>
    <div class="info">
      <strong>Sinh viên:</strong> Lù Đình Hưng<br>
      <strong>Mã sinh viên:</strong> K235480106033<br>
      <strong>Lớp:</strong> K59.KTP<br>
      <strong>Học phần:</strong> Lập trình web<br>
      <strong>Tên miền:</strong> web2.dinhhungtnut.id.vn
    </div>
    <ul>
      <li>Hệ điều hành: Ubuntu Server trên VMware</li>
      <li>Container: Docker và Docker Compose</li>
      <li>Web server: Nginx (Virtual Host)</li>
      <li>Công khai Internet: Cloudflare Tunnel (cloudflared)</li>
    </ul>
    <footer>Hai website dùng chung 1 Nginx nhưng khác tên miền và khác thư mục gốc.</footer>
  </div>
</body>
</html>
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/2f4b53ec-0003-4fb9-ac20-fc6785ecfc7d" />


*Mã nguồn `web1/index.html` trong trình soạn thảo.*

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/227e1abf-17ae-4db9-9cba-fdeec9281a15" />


*Mã nguồn `web2/index.html` trong trình soạn thảo.*

## PHẦN E. KHỞI CHẠY HỆ THỐNG VÀ KIỂM TRA

### Bước 1.13. Kiểm tra cú pháp và tải image

```bash
docker compose config --quiet && echo "docker-compose.yml hop le"
docker compose pull
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/188d57b5-dbe0-4566-bd50-144f07604a1e" />


* Kết quả kiểm tra cấu hình hợp lệ và quá trình `docker compose pull` tải image.*

### Bước 1.14. Khởi chạy toàn bộ dịch vụ

```bash
docker compose up -d
docker compose ps
```

Kết quả mong đợi: 5 container `nginx`, `nodered`, `mariadb`, `phpmyadmin`, `cloudflared` đều ở trạng thái **Up/running**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/3e44dc5a-db19-4113-824c-874b8f0a928b" />

*Kết quả `docker compose ps` – đủ 5 dịch vụ đang chạy.*

### Bước 1.15. Kiểm tra cấu hình Nginx và nhật ký cloudflared

```bash
docker compose exec nginx nginx -t
docker compose logs cloudflared --tail 20
```

- `nginx -t` phải báo `syntax is ok` và `test is successful`.

- Log của `cloudflared` có các dòng dạng `Registered tunnel connection` chứng tỏ đường hầm đã kết nối tới Cloudflare.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/df77a6f5-16e5-4a99-a44d-40ad98678799" />



*Kết quả `nginx -t` và log `cloudflared` có dòng "Registered tunnel connection".*

### Bước 1.16. Kiểm tra tunnel trên Cloudflare

Vào **Zero Trust → Networks → Tunnels**, trạng thái tunnel `tunnel-k235480106033` phải là **Healthy**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/d1bfd0c3-9ef1-4798-8871-d09024280dbf" />


*Tunnel ở trạng thái Healthy trên Cloudflare.*

### Bước 1.17. Kiểm tra từng dịch vụ trên trình duyệt

1. Mở trình duyệt trên máy thật, truy cập **https://web1.dinhhungtnut.id.vn** – phải thấy Website 1 với thông tin sinh viên.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/13ee1ebc-3f5c-4019-b40c-675bf88d52f8" />


*Website 1 truy cập qua tên miền thật.*

2. Truy cập **https://web2.dinhhungtnut.id.vn** – phải thấy Website 2 (giao diện khác Website 1).

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/0282db86-6ee9-4d7b-a8b2-d59abb269c01" />


* Website 2 truy cập qua tên miền thật.*

3. Truy cập **http://IP-VM:8081** – đăng nhập phpMyAdmin bằng tài khoản `root`.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/bc8ecb16-1c3e-4c99-8656-630fd0cb0c45" />


*Giao diện phpMyAdmim`.*

4. Truy cập **http://IP-VM:1880** – giao diện Node-RED.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/7af0ad3c-ddec-457a-8039-4aae6dc78ac3" />


*Giao diện soạn thảo Node-RED.*



## TỔNG KẾT VÀ BÀI HỌC KINH NGHIỆM – BÀI TẬP 1

### 1. Kết quả đạt được

- Dựng thành công máy chủ Ubuntu Server trên VMware, cài Docker và Docker Compose.

- Chạy đồng thời 5 dịch vụ `nginx`, `nodered`, `mariadb`, `phpmyadmin`, `cloudflared` bằng một tệp `docker-compose.yml`.

- Cấu hình Nginx Virtual Host chạy độc lập 02 website cho 02 tên miền phụ `web1` và `web2`.

- Công khai website ra Internet bằng tên miền thật `dinhhungtnut.id.vn` thông qua Cloudflare Tunnel, có HTTPS tự động và không cần mở cổng trên router.

### 2. Các lỗi kỹ thuật đã gặp và cách khắc phục

| STT | Lỗi gặp phải | Nguyên nhân | Cách khắc phục |
|---|---|---|---|
| 1 | `permission denied while trying to connect to the Docker daemon socket` | User `hung` chưa thuộc nhóm `docker` | Chạy `sudo usermod -aG docker $USER` rồi đăng nhập lại hoặc `newgrp docker` |
| 2 | Tên miền ở trạng thái *Pending Nameserver Update* trên Cloudflare | Nameserver tại nhà đăng ký chưa được cập nhật hoặc chưa lan truyền | Kiểm tra lại 02 nameserver đã nhập đúng, chờ lan truyền rồi bấm *Check nameservers now* |
| 3 | Truy cập tên miền báo **Error 502 Bad Gateway** | Khai báo URL của Public Hostname là `localhost:80` nên `cloudflared` (trong container) không tìm thấy Nginx | Đổi URL thành `http://nginx:80` (tên dịch vụ trong mạng Docker) |
| 4 | Node-RED liên tục khởi động lại, log báo `EACCES: permission denied, open '/data/...'` | Thư mục `nodered/data` thuộc `root`, trong khi container chạy UID 1000 | `sudo chown -R 1000:1000 nodered/data` rồi `docker compose restart nodered` |
| 5 | Nginx báo `host not found in upstream "nodered"` | Container Nginx và Node-RED không cùng mạng hoặc Nginx khởi động trước | Đặt tất cả dịch vụ vào cùng mạng `web-net`, dùng `depends_on` và chạy lại `docker compose up -d` |
| 6 | Truy cập tên miền ra trang mặc định hoặc 404 | `server_name` gõ sai hoặc quên nạp lại cấu hình | Sửa đúng `server_name`, chạy `nginx -t` và `nginx -s reload` |

### 3. Kiến thức rút ra

- Phân biệt được **máy ảo** (VMware) và **container** (Docker); hiểu vai trò của `docker-compose.yml` trong việc mô tả toàn bộ hệ thống bằng mã (Infrastructure as Code).

- Hiểu cơ chế **Virtual Host** của Nginx: cùng một địa chỉ IP/cổng 80 vẫn phục vụ nhiều website nhờ header `Host`.

- Hiểu nguyên lý **Cloudflare Tunnel**: kết nối đi ra từ máy chủ tới Cloudflare, nên không cần IP tĩnh hay mở/chuyển tiếp cổng, đồng thời được che giấu IP thật và có HTTPS.

- Rèn kỹ năng đọc log (`docker compose logs`) để chẩn đoán lỗi và kiểm tra cấu hình bằng `nginx -t`.

---

# BÀI TẬP 2 – XÂY DỰNG VÀ TÍCH HỢP DỊCH VỤ API


## PHẦN A. THIẾT KẾ API

### Bước 2.1. Đặc tả API do sinh viên tự thiết kế

**Chủ đề:** API tính **học bổng khuyến khích học tập** cho danh sách sinh viên dựa trên điểm trung bình (GPA).

| Mục | Nội dung |
|---|---|
| Endpoint | `GET https://api.dinhhungtnut.id.vn/api/dssv` |
| Tham số (tuỳ chọn) | `min` – GPA tối thiểu để lọc (0 đến 4, mặc định 0) |
| Định dạng phản hồi | JSON (UTF-8) |

**Thuật toán xử lý dữ liệu:**

1. Đọc danh sách sinh viên gốc (họ tên, GPA).

2. Đọc tham số `min`; nếu không hợp lệ (nhỏ hơn 0 hoặc lớn hơn 4) thì trả lỗi `ok: 0` kèm mã HTTP 400.

3. Lọc các sinh viên có GPA lớn hơn hoặc bằng `min`.

4. Xếp loại và tính tiền học bổng (`money`) theo bảng sau:

| GPA | Xếp loại | Học bổng (đồng) |
|---|---|---|
| ≥ 3.6 | Xuất sắc | 5.000.000 |
| ≥ 3.2 và < 3.6 | Giỏi | 3.000.000 |
| ≥ 2.5 và < 3.2 | Khá | 1.000.000 |
| < 2.5 | Chưa đạt | 0 |

5. Sắp xếp giảm dần theo học bổng, nếu bằng nhau thì giảm dần theo GPA; đánh số thứ tự `stt`.

6. Tính tổng số sinh viên và tổng tiền học bổng rồi trả về JSON.

**Định dạng JSON phản hồi (thành công):**

```json
{
  "ok": 1,
  "msg": "thành công",
  "tong_sv": 5,
  "tong_tien": 12000000,
  "dssv": [
    { "stt": 1, "name": "Nguyễn Văn An", "gpa": 3.82, "xeploai": "Xuất sắc", "money": 5000000 },
    { "stt": 2, "name": "Lù Đình Hưng", "gpa": 3.45, "xeploai": "Giỏi", "money": 3000000 }
  ]
}
```

**Định dạng JSON phản hồi (lỗi tham số):**

```json
{
  "ok": 0,
  "msg": "Tham số min phải nằm trong khoảng 0 đến 4",
  "dssv": []
}
```

## PHẦN B. XÂY DỰNG BACKEND API BẰNG NODE-RED

### Bước 2.2. Mở trình soạn thảo Node-RED

1. Kiểm tra container Node-RED đang chạy:

```bash
docker compose ps nodered
```

2. Mở trình duyệt trên máy thật, vào **http://IP-VM:1880**.

3. Đổi tên tab flow: nhấp đúp vào tab **Flow 1** → đặt tên `API_K235480106033` → **Done**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/3cd1cc59-dc6f-47b9-a2f8-78845e82e26a" />


*Giao diện Node-RED với tab flow `API_K235480106033`.*

### Bước 2.3. Thêm node `http in`

1. Kéo node **http in** từ bảng bên trái (nhóm *network*) vào vùng làm việc.

2. Nhấp đúp để cấu hình:

   - Method: **GET**

   - URL: `/api/dssv`

   - Name: `GET /api/dssv`

3. Bấm **Done**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/7ff95b6f-2c6e-4b65-b2a6-1e599d403d69" />


*Hộp thoại cấu hình node `http in` (GET, URL `/api/dssv`).*

### Bước 2.4. Thêm node `function` (thuật toán xử lý)

1. Kéo node **function** vào vùng làm việc, đặt tên `Tinh hoc bong`.

2. Dán đoạn mã sau vào tab **On Message**:

```javascript
// ===== Du lieu goc (du lieu mau) =====
const dsGoc = [
  { name: 'Lù Đình Hưng',     gpa: 3.45 },
  { name: 'Nguyễn Văn An',    gpa: 3.82 },
  { name: 'Trần Thị Bình',    gpa: 3.10 },
  { name: 'Phạm Quốc Cường',  gpa: 2.65 },
  { name: 'Lê Minh Đức',      gpa: 2.20 }
];

// ===== Ham xep loai va tinh hoc bong =====
function tinhHocBong(gpa) {
  if (gpa >= 3.6) return { xeploai: 'Xuất sắc', money: 5000000 };
  if (gpa >= 3.2) return { xeploai: 'Giỏi',     money: 3000000 };
  if (gpa >= 2.5) return { xeploai: 'Khá',      money: 1000000 };
  return { xeploai: 'Chưa đạt', money: 0 };
}

// ===== Doc tham so min tu query string =====
let min = parseFloat(msg.req.query.min);
if (isNaN(min)) min = 0;

if (min < 0 || min > 4) {
  msg.statusCode = 400;
  msg.payload = { ok: 0, msg: 'Tham số min phải nằm trong khoảng 0 đến 4', dssv: [] };
  return msg;
}

// ===== Loc - tinh toan - sap xep - danh so =====
const dssv = dsGoc
  .filter(sv => sv.gpa >= min)
  .map(sv => ({ name: sv.name, gpa: sv.gpa, ...tinhHocBong(sv.gpa) }))
  .sort((a, b) => (b.money - a.money) || (b.gpa - a.gpa))
  .map((sv, i) => ({ stt: i + 1, ...sv }));

const tongTien = dssv.reduce((t, sv) => t + sv.money, 0);

// ===== Dong goi ket qua JSON =====
msg.statusCode = 200;
msg.payload = {
  ok: 1,
  msg: 'thành công',
  tong_sv: dssv.length,
  tong_tien: tongTien,
  dssv: dssv
};
return msg;
```

3. Bấm **Done**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/d47a55be-87d6-4b36-b9dd-7b7013250693" />


*ộp thoại node `function` chứa mã thuật toán.*

### Bước 2.5. Thêm node `http response` và nối dây

1. Kéo node **http response** vào vùng làm việc; để Status code trống (lấy từ `msg.statusCode`), Name đặt là `Tra ve JSON`.

2. Nối dây: `http in` → `function` → `http response`.

3. Bấm nút đỏ **Deploy** ở góc trên bên phải để triển khai.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/75280b92-308e-4326-b992-65153725c5a3" />



* Flow hoàn chỉnh gồm 3 node `http in` → `function` → `http response`.*

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/ec265bfc-5ceb-43da-846b-e42b5c945a3c" />


*Thông báo "Successfully deployed" sau khi bấm Deploy.*

### Bước 2.6. Kiểm thử API nội bộ (trước khi qua Nginx)

1. Trên máy ảo, gọi thử API trực tiếp vào Node-RED:

```bash
curl -s http://localhost:1880/api/dssv | python3 -m json.tool
curl -s "http://localhost:1880/api/dssv?min=3.2" | python3 -m json.tool
curl -s "http://localhost:1880/api/dssv?min=9" | python3 -m json.tool
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/7a29acfc-17c3-4177-b793-3e99393932cd" />


*Kết quả 3 lệnh `curl` – trường hợp đủ dữ liệu, trường hợp lọc `min=3.2`, trường hợp lỗi `min=9`.*

2. Mở trình duyệt trên máy thật, vào **http://IP-VM:1880/api/dssv** để xem JSON.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/a7f9de4e-8794-48ff-b0a1-e67f85eb5f80" />


*JSON hiển thị trên trình duyệt khi gọi trực tiếp qua IP máy ảo.*

## PHẦN C. ĐỊNH TUYẾN API QUA REVERSE PROXY NGINX

### Bước 2.7. Thêm server block cho `api.dinhhungtnut.id.vn`

Mở lại tệp cấu hình và **thêm vào cuối** tệp:

```bash
nano nginx/conf.d/default.conf
```

```nginx
# ==== Bai 2: api.dinhhungtnut.id.vn (giao dien + API) ====
server {
    listen 80;
    server_name api.dinhhungtnut.id.vn;

    root /usr/share/nginx/html/bai2;
    index index.html;

    access_log /var/log/nginx/api.access.log;
    error_log  /var/log/nginx/api.error.log;

    # Giao dien (HTML/JS)
    location / {
        try_files $uri $uri/ =404;
    }

    # Dinh tuyen /api/ toi Node-RED (Reverse Proxy)
    location /api/ {
        proxy_pass http://nodered:1880;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
        proxy_connect_timeout 10s;
        proxy_read_timeout 30s;
    }
}
```

**Giải thích:**

- `location /api/`: mọi yêu cầu có đường dẫn bắt đầu bằng `/api/` sẽ được chuyển tiếp cho Node-RED.

- `proxy_pass http://nodered:1880;` (không có dấu `/` ở cuối): giữ nguyên đường dẫn gốc, nên `/api/dssv` được chuyển nguyên vẹn thành `/api/dssv` và khớp với URL của node `http in`.

- Trang HTML và API cùng một tên miền (cùng *origin*) nên trình duyệt **không phát sinh lỗi CORS**.

- Trang chạy qua HTTPS và gọi API bằng đường dẫn tương đối `/api/dssv` nên cũng chạy HTTPS, **không gặp lỗi Mixed Content**.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/d78db19d-55b6-4d91-b57f-c637060a31a6" />


*Tệp `default.conf` với server block `api.dinhhungtnut.id.vn` và `location /api/`.*

### Bước 2.8. Kiểm tra và nạp lại cấu hình Nginx

```bash
docker compose exec nginx nginx -t
docker compose exec nginx nginx -s reload
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/8e7f0471-72c5-4745-b67d-77c1dcb50879" />

*nginx -t` báo thành công và lệnh reload không lỗi.*

### Bước 2.9. Thêm Public Hostname `api` trên Cloudflare

Trong Cloudflare vào **Zero Trust → Networks → Tunnels → tunnel-k235480106033 → Public Hostname → Add**:

| Subdomain | Domain | Type | URL |
|---|---|---|---|
| api | dinhhungtnut.id.vn | HTTP | nginx:80 |

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/682bc4d4-b280-4cbe-8674-413943c891f3" />

*Danh sách Public Hostname có thêm `api.dinhhungtnut.id.vn` → `http://nginx:80`.*

## PHẦN D. TÍCH HỢP FRONTEND (JAVASCRIPT FETCH)

### Bước 2.10. Viết trang HTML gọi API

```bash
nano nginx/html/bai2/index.html
```

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bài 2 - API Học bổng - Lù Đình Hưng - K235480106033</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #eef7f1; color: #14301f; padding: 24px; }
    .wrap { max-width: 860px; margin: 0 auto; }
    .info { background: #fff; border-left: 8px solid #2b9348; border-radius: 10px; padding: 16px 20px;
            box-shadow: 0 4px 16px rgba(0,0,0,.1); margin-bottom: 20px; line-height: 1.8; }
    .info h1 { margin: 0 0 8px; font-size: 22px; color: #2b9348; }
    .tool { background: #fff; border-radius: 10px; padding: 16px 20px; box-shadow: 0 4px 16px rgba(0,0,0,.1); }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 12px; }
    input { padding: 8px 10px; width: 120px; border: 1px solid #b7cdbf; border-radius: 6px; }
    button { padding: 9px 18px; border: 0; border-radius: 6px; background: #2b9348; color: #fff;
             font-weight: bold; cursor: pointer; }
    button:hover { background: #207a3a; }
    #trangthai { margin: 8px 0; font-style: italic; }
    #tongket { margin: 8px 0; font-weight: bold; }
    .loi { color: #c92a2a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cfe0d5; padding: 8px 10px; text-align: left; }
    th { background: #2b9348; color: #fff; }
    td.num { text-align: right; }
    tr:nth-child(even) td { background: #f5fbf7; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="info">
      <h1>BÀI TẬP 2 – GỌI API NODE-RED BẰNG JAVASCRIPT</h1>
      <strong>Họ và tên:</strong> Lù Đình Hưng &nbsp;|&nbsp;
      <strong>MSSV:</strong> K235480106033<br>
      <strong>Lớp:</strong> K59.KTP &nbsp;|&nbsp;
      <strong>Học phần:</strong> Lập trình web<br>
      <strong>Tên miền:</strong> api.dinhhungtnut.id.vn
    </div>

    <div class="tool">
      <div class="row">
        <label for="min">GPA tối thiểu (0 – 4):</label>
        <input id="min" type="number" step="0.1" min="0" max="4" placeholder="vd: 3.2">
        <button id="btnGoi" type="button">Gọi API</button>
        <button id="btnTatCa" type="button">Lấy tất cả</button>
      </div>

      <div id="trangthai">Nhấn “Gọi API” để tải dữ liệu.</div>
      <div id="tongket"></div>

      <table>
        <thead>
          <tr>
            <th>STT</th><th>Họ và tên</th><th>GPA</th><th>Xếp loại</th><th>Học bổng</th>
          </tr>
        </thead>
        <tbody id="bang"></tbody>
      </table>
    </div>
  </div>

  <script>
    // Duong dan tuong doi => cung origin, khong loi CORS / Mixed Content
    const API_URL = '/api/dssv';

    const $ = (id) => document.getElementById(id);
    const dinhDangTien = (n) => n.toLocaleString('vi-VN') + ' đ';

    function themO(tr, text, lop) {
      const td = document.createElement('td');
      td.textContent = text;            // textContent: tranh chen ma doc hai (XSS)
      if (lop) td.className = lop;
      tr.appendChild(td);
    }

    async function taiDuLieu(min) {
      const tbody = $('bang');
      tbody.replaceChildren();
      $('tongket').textContent = '';
      $('trangthai').className = '';
      $('trangthai').textContent = 'Đang gọi API...';

      const url = (min === '' || min === undefined) ? API_URL
                  : API_URL + '?min=' + encodeURIComponent(min);

      try {
        const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
        const data = await res.json();

        if (data.ok !== 1) {
          $('trangthai').className = 'loi';
          $('trangthai').textContent = 'API báo lỗi (HTTP ' + res.status + '): ' + data.msg;
          return;
        }

        $('trangthai').textContent = 'Kết quả: ' + data.msg + ' (HTTP ' + res.status + ')';
        $('tongket').textContent = 'Tổng số sinh viên: ' + data.tong_sv +
                                   ' | Tổng học bổng: ' + dinhDangTien(data.tong_tien);

        data.dssv.forEach((sv) => {
          const tr = document.createElement('tr');
          themO(tr, sv.stt);
          themO(tr, sv.name);
          themO(tr, sv.gpa.toFixed(2));
          themO(tr, sv.xeploai);
          themO(tr, dinhDangTien(sv.money), 'num');
          tbody.appendChild(tr);
        });
      } catch (err) {
        $('trangthai').className = 'loi';
        $('trangthai').textContent = 'Không gọi được API: ' + err.message;
      }
    }

    $('btnGoi').addEventListener('click', () => taiDuLieu($('min').value.trim()));
    $('btnTatCa').addEventListener('click', () => { $('min').value = ''; taiDuLieu(''); });
  </script>
</body>
</html>
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/553bc228-60ca-4e91-a2ff-34d3b654e492" />


*Mã nguồn `bai2/index.html` (phần JavaScript dùng `fetch`).*

## PHẦN E. KIỂM THỬ TOÀN BỘ HỆ THỐNG

### Bước 2.11. Kiểm thử API qua tên miền thật

1. Mở trình duyệt, truy cập **https://api.dinhhungtnut.id.vn/api/dssv** – phải thấy JSON.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/3b29cb80-9279-431a-994f-738822965826" />



* JSON trả về từ API qua tên miền thật (thấy URL, ổ khóa HTTPS, taskbar, giờ hệ thống).*

2. Thử tham số lọc: **https://api.dinhhungtnut.id.vn/api/dssv?min=3.2**

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/ac513533-8730-410c-9f2d-497da618944f" />


*JSON khi truyền `min=3.2` (chỉ còn sinh viên có GPA ≥ 3.2).*

3. Thử trường hợp lỗi: **https://api.dinhhungtnut.id.vn/api/dssv?min=9**

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/cd27e7c5-c155-4622-8e46-f1e24f6415af" />


*JSON báo lỗi `ok: 0` khi tham số không hợp lệ.*

4. Kiểm tra bằng dòng lệnh từ máy ảo:

```bash
curl -s https://api.dinhhungtnut.id.vn/api/dssv | python3 -m json.tool
curl -sI https://api.dinhhungtnut.id.vn/api/dssv | head -n 8
```

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/2bae24cd-6897-4a72-92c3-3b31efe3cca5" />


*Kết quả `curl` tới API qua tên miền thật, mã trả về `HTTP/2 200`.*

### Bước 2.12. Kiểm thử giao diện Frontend

1. Mở **https://api.dinhhungtnut.id.vn** – trang hiển thị thông tin sinh viên và form gọi API.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/6104ddf7-78fd-4866-aab7-f1764f9d32c4" />


*Trang giao diện Bài 2 với thông tin Họ tên, MSSV, Lớp, Học phần.*

2. Bấm **Lấy tất cả** – bảng hiển thị toàn bộ sinh viên.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/d6a36313-7a90-44e3-beea-13c16ff13dda" />


*Bảng kết quả hiển thị dữ liệu JSON lấy từ API.*

3. Nhập `3.2` vào ô GPA rồi bấm **Gọi API** – bảng chỉ còn các dòng thoả điều kiện.

<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/4eca5da2-65e8-4b8e-a287-8f7b899b2a32" />


*Kết quả sau khi lọc GPA ≥ 3.2.*



## TỔNG KẾT VÀ BÀI HỌC KINH NGHIỆM – BÀI TẬP 2

### 1. Kết quả đạt được

- Xây dựng thành công RESTful API bằng Node-RED với 3 node `http in`, `function`, `http response`; thuật toán xử lý do sinh viên tự thiết kế (lọc, xếp loại, tính học bổng, sắp xếp, thống kê) và xử lý được tình huống lỗi tham số.

- Cấu hình Nginx `location /api/` kết hợp `proxy_pass` để định tuyến yêu cầu từ Client tới Node-RED.

- Trang HTML dùng JavaScript `fetch` gọi API, nhận JSON và hiển thị trực quan dạng bảng; hoạt động qua tên miền thật `api.dinhhungtnut.id.vn` có HTTPS.

- Không phát sinh lỗi CORS hay Mixed Content (đã chứng minh bằng DevTools).

### 2. Các lỗi kỹ thuật đã gặp và cách khắc phục

| STT | Lỗi gặp phải | Nguyên nhân | Cách khắc phục |
|---|---|---|---|
| 1 | Gọi API trả về `404 Not Found` | Đường dẫn trong node `http in` (`/api/dssv`) không khớp với đường dẫn gọi, hoặc chưa bấm **Deploy** | Kiểm tra lại URL của node, bấm **Deploy** và gọi lại |
| 2 | Gọi API qua Nginx báo `502 Bad Gateway` | `proxy_pass` dùng sai tên dịch vụ/cổng (ví dụ `localhost:1880`) | Sửa thành `proxy_pass http://nodered:1880;` rồi `nginx -s reload` |
| 3 | Gọi API từ trang HTML báo lỗi **CORS** | Trang gọi API bằng địa chỉ khác origin (`http://IP-VM:1880/...`) | Đổi sang đường dẫn tương đối `/api/dssv` và để Nginx proxy cùng tên miền |
| 4 | Trình duyệt chặn với lỗi **Mixed Content** | Trang chạy HTTPS nhưng JavaScript gọi API bằng `http://` | Dùng đường dẫn tương đối `/api/dssv` để kế thừa giao thức HTTPS |
| 5 | Tiếng Việt trong JSON bị lỗi hiển thị | Gửi dữ liệu không đúng mã hóa UTF-8 | Để Node-RED trả `msg.payload` là đối tượng (tự động `application/json; charset=utf-8`) và khai báo `<meta charset="UTF-8">` trong HTML |
| 6 | Sửa code trong `function` nhưng kết quả không đổi | Chưa Deploy hoặc trình duyệt dùng bộ nhớ đệm | Bấm **Deploy**, tải lại trang bằng `Ctrl + F5` |

### 3. Kiến thức rút ra

- Hiểu mô hình **Client – Reverse Proxy – Backend**: trình duyệt chỉ làm việc với một tên miền; Nginx phân luồng yêu cầu tĩnh và yêu cầu API.

- Hiểu nguyên nhân và cách tránh **CORS** (khác origin) và **Mixed Content** (HTTPS gọi HTTP) bằng cách dùng chung origin qua reverse proxy.

- Biết thiết kế một API REST đơn giản: có tham số truy vấn, mã trạng thái HTTP phù hợp (200/400) và JSON thống nhất với trường `ok`, `msg`.

- Biết dùng `fetch` bất đồng bộ (`async/await`), xử lý lỗi bằng `try/catch` và hiển thị dữ liệu an toàn bằng `textContent`.

- Biết dùng DevTools (Network, Console) để kiểm chứng và gỡ lỗi giao tiếp Client – Server.

---
"# LAPTRINHWEBTH" 
