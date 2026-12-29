import os
from dotenv import load_dotenv, find_dotenv
from groq import Groq

load_dotenv(find_dotenv())
client = Groq()

response = client.chat.completions.create(
    model=os.getenv("GROQ_MODEL"),
    messages=[{"role": "user",
               "content": "Payment service returns 503. Give 2 possible causes in short."}],
)
print(response.choices[0].message.content)