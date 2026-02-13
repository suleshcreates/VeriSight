# VeriSight Forensics Engine

VeriSight is a cutting-edge forensic analysis platform designed to detect manipulation in digital media. Utilizing advanced deep learning models and a sleek, modern interface, VeriSight provides comprehensive tools for image and video authentication, deepfake detection, and forensic analysis.

![VeriSight Banner](public/og-image.png)

## 🚀 Key Features

*   **Deepfake Detection**: Advanced AI algorithms to identify manipulated faces and synthetic media.
*   **Video Forensics**: Frame-by-frame analysis with anomaly detection.
*   **Image Authenticity**: Tools to detect metadata tampering and pixel-level inconsistencies.
*   **Real-time Analysis**: Fast processing pipeline optimized for performance.
*   **Professional Reporting**: Detailed analysis reports with confidence scores and visualizations.
*   **Secure & Private**: Local processing ensures sensitive data remains secure.

## 🛠️ Tech Stack

### Frontend
*   **Framework**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
*   **Language**: [TypeScript](https://www.typescriptlang.org/)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
*   **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
*   **Animations**: [Framer Motion](https://www.framer.com/motion/)
*   **Icons**: [Lucide React](https://lucide.dev/)
*   **Visualization**: [Recharts](https://recharts.org/)

### Backend
*   **Framework**: [FastAPI](https://fastapi.tiangolo.com/)
*   **Machine Learning**: [PyTorch](https://pytorch.org/), [Transformers](https://huggingface.co/docs/transformers/index)
*   **Image Processing**: [OpenCV](https://opencv.org/), [Pillow](https://python-pillow.org/)
*   **Server**: [Uvicorn](https://www.uvicorn.org/)

## 📦 Installation

### Prerequisites
*   Node.js (v18+)
*   Python (v3.10+)
*   Git

### 1. Clone the Repository
```bash
git clone https://github.com/suleshcreates/VeriSight.git
cd VeriSight
```

### 2. Backend Setup
Navigate to the backend directory and set up the Python environment.

```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Frontend Setup
Navigate to the root directory (or src folder depending on structure) and install dependencies.

```bash
# From project root
npm install
```

## 🏃‍♂️ Usage

### Start Backend Server
```bash
cd backend
# Make sure venv is activated
uvicorn main:app --reload
```

### Start Frontend Application
```bash
# From project root
npm run dev
```

The application will be available at `http://localhost:5173`.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1.  Fork the project
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ by <a href="https://github.com/suleshcreates">Sulesh Creates</a>
</p>
