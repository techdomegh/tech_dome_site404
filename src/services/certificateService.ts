import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { db, storage } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export const generateCertificate = async (userName: string, courseTitle: string, userId: string, courseId: string) => {
  const certificateCode = `TD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
  const issuedAt = new Date();

  // Create a hidden element for the certificate
  const element = document.createElement('div');
  element.style.width = '800px';
  element.style.height = '600px';
  element.style.padding = '40px';
  element.style.background = '#001F3F';
  element.style.color = '#00FFFF';
  element.style.fontFamily = 'sans-serif';
  element.style.display = 'flex';
  element.style.flexDirection = 'column';
  element.style.alignItems = 'center';
  element.style.justifyContent = 'center';
  element.style.border = '10px solid #00FF00';
  element.style.position = 'absolute';
  element.style.left = '-9999px';

  element.innerHTML = `
    <div style="text-align: center; border: 2px solid #00FFFF; padding: 40px; width: 100%; height: 100%; box-sizing: border-box;">
      <h1 style="font-size: 48px; margin-bottom: 10px; color: #00FF00;">TECH DOME ACADEMY</h1>
      <p style="font-size: 18px; letter-spacing: 4px; margin-bottom: 40px;">CERTIFICATE OF COMPLETION</p>
      <p style="font-size: 14px; color: #66CCFF;">This is to certify that</p>
      <h2 style="font-size: 36px; margin: 20px 0; color: #FFFFFF;">${userName}</h2>
      <p style="font-size: 14px; color: #66CCFF;">has successfully completed the course</p>
      <h3 style="font-size: 24px; margin: 20px 0; color: #00FFFF;">${courseTitle}</h3>
      <div style="margin-top: 40px; display: flex; justify-content: space-between; width: 100%;">
        <div style="text-align: left;">
          <p style="font-size: 12px; color: #66CCFF;">Date Issued</p>
          <p style="font-size: 14px; color: #FFFFFF;">${issuedAt.toLocaleDateString()}</p>
        </div>
        <div style="text-align: right;">
          <p style="font-size: 12px; color: #66CCFF;">Certificate Code</p>
          <p style="font-size: 14px; color: #FFFFFF;">${certificateCode}</p>
        </div>
      </div>
      <div style="margin-top: 40px;">
        <p style="font-size: 10px; color: #66CCFF;">Verify at techdome.academy/verify</p>
      </div>
    </div>
  `;

  document.body.appendChild(element);

  try {
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('l', 'px', [800, 600]);
    pdf.addImage(imgData, 'PNG', 0, 0, 800, 600);
    const pdfBlob = pdf.output('blob');

    // Upload to Firebase Storage
    const storageRef = ref(storage, `certificates/${certificateCode}.pdf`);
    await uploadBytes(storageRef, pdfBlob);
    const pdfUrl = await getDownloadURL(storageRef);

    // Save to Firestore
    await addDoc(collection(db, 'certificates'), {
      userId,
      courseId,
      certificateCode,
      issuedAt: serverTimestamp(),
      pdfUrl
    });

    return pdfUrl;
  } catch (error) {
    console.error('Certificate Generation Error:', error);
    throw error;
  } finally {
    document.body.removeChild(element);
  }
};
