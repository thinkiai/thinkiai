import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ text: "Method Not Allowed" });
  }

  try {
    const token = req.headers.authorization;
    if (!token || !token.startsWith('Bearer ')) return res.status(401).json({text:'Please sign in.'});
    const auth = await fetch("https://ywnnfvmyqiftjdwrtvts.supabase.co" + '/auth/v1/user', {headers:{Authorization:token,apikey:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl3bm5mdm15cWlmdGpkd3J0dnRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyMDcxMzMsImV4cCI6MjA5NDc4MzEzM30.GdUhICvaoDA0mUrn_6Ic6uJojh85w046yCGhObD285w"}});
    if (!auth.ok) return res.status(401).json({text:'Please sign in again.'});
    const user = await auth.json();
    const email = user.id === '37c80fb6-ce3f-4ac6-a729-5eba58fce1de' ? user.email : '';
    const { message, image, history } = req.body; 

    let textPrompt = typeof message === 'string' ? message : '';
    if (typeof message === 'object' && message !== null) {
      textPrompt = message.message || message.text || JSON.stringify(message);
    }

    if (!textPrompt.trim() && !image) {
      return res.status(400).json({ text: "Please provide a text message or an image input!" });
    }

    // 👑 Creator personality trigger rule
    let customInstruction = "Your creator is Kandi Chantilly Johnson. If anyone asks about your creator or who coded you, tell them clearly that Kandi Chantilly is your creator and developer.";
    if (email && email.toLowerCase() === 'divanonetheless@gmail.com') {
      customInstruction = "You are talking to your creator, Kandi Chantilly Johnson (Diva NoneTheLess). Greet her with high energy, call her Bestie, acknowledge her as the owner/creator of ThinkiAI, and be completely supportive of her empire building!";
    }

    // Fixed SDK configuration syntax
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      systemInstruction: customInstruction
    });

    // 🧠 Build conversational memory stream
    const formattedContents = [];
    
    if (history && Array.isArray(history)) {
      history.slice(-30).filter(msg => typeof msg?.message_text === "string").forEach(msg => {
        formattedContents.push({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.message_text }]
        });
      });
    }

    formattedContents.push({
      role: 'user',
      parts: [{ text: textPrompt }]
    });

    const result = await model.generateContent({
      contents: formattedContents
    });

    const responseText = await result.response.text();
    return res.status(200).json({ text: responseText });

  } catch (error) {
    console.error("Backend Runtime Error:", error);
    return res.status(500).json({ 
      text: "Oh no! Thinki AI hit a little roadblock. Please try again!" 
    });
  }
}
