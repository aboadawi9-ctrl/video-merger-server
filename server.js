const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(cors()); // للسماح للموقع بالاتصال بالسيرفر بدون مشاكل

// إعداد مكان تخزين الفيديوهات المؤقتة
const upload = multer({ dest: 'uploads/' });

app.post('/merge', upload.array('videos'), (req, res) => {
    if (!req.files || req.files.length < 2) {
        return res.status(400).send('يجب رفع فيديوهين على الأقل');
    }

    const fileListPath = path.join(__dirname, 'files.txt');
    const outputPath = path.join(__dirname, 'output.mp4');
    
    // تجهيز قائمة الفيديوهات لـ FFmpeg
    const fileContent = req.files.map(f => `file '${f.path}'`).join('\n');
    fs.writeFileSync(fileListPath, fileContent);

    console.log('جاري بدء عملية الدمج أونلاين...');

    // أمر الدمج باستخدام FFmpeg
    // ملاحظة: استخدمنا -c copy ليكون الدمج سريعاً جداً بدون إعادة ضغط
    const command = `ffmpeg -f concat -safe 0 -i ${fileListPath} -c copy ${outputPath}`;

    exec(command, (error) => {
        if (error) {
            console.error('خطأ في الدمج:', error);
            return res.status(500).send('حدث خطأ أثناء معالجة الفيديوهات');
        }

        // إرسال الملف النهائي للمستخدم
        res.download(outputPath, 'Merged_Video.mp4', (err) => {
            // تنظيف الملفات المؤقتة بعد التحميل
            req.files.forEach(f => fs.unlinkSync(f.path));
            if (fs.existsSync(fileListPath)) fs.unlinkSync(fileListPath);
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        });
    });
});

// تشغيل السيرفر على المنفذ المتاح (Render يحدد المنفذ تلقائياً)
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

