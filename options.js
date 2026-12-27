// Gender, qualification, employment, industry and age lists are also checked in supabase/schema.sql.
// If you change them here, change them there too.
window.OPTIONS = {
  gender: ["Female","Male","Other"],
  age_bracket: ["18-24","25-29","30-35","36-45","46-59","60+"],
  qualification: ["Below Matric","Matric / NSC","Higher Certificate","TVET / N Certificate","Diploma","Advanced Diploma","Bachelor's Degree","Honours / Postgraduate Diploma","Master's Degree","Doctorate (PhD)"],
  employment: ["Unemployed","Employed","Self-employed","Retired"],
  industry: ["Agriculture and agro-processing", "Arts, media and entertainment", "Construction and property", "Education and training", "Energy and utilities", "Engineering", "Financial services and accounting", "Government and public service", "Health and social services", "Information technology", "Legal", "Legislature", "Local government", "Manufacturing", "Mining", "Non-profit and community work", "Parliamentarian", "Retail and wholesale", "Tourism and hospitality", "Transport and logistics", "Other"],
  institution: ["None / did not attend",
    "Cape Peninsula University of Technology","Central University of Technology","Durban University of Technology","Mangosuthu University of Technology","Nelson Mandela University","North-West University","Rhodes University","Sefako Makgatho Health Sciences University","Sol Plaatje University","Stellenbosch University","Tshwane University of Technology","University of Cape Town","University of Fort Hare","University of Johannesburg","University of KwaZulu-Natal","University of Limpopo","University of Mpumalanga","University of Pretoria","University of South Africa (UNISA)","University of the Free State","University of the Western Cape","University of the Witwatersrand","University of Venda","University of Zululand","Vaal University of Technology","Walter Sisulu University",
    "Capricorn TVET College","Lephalale TVET College","Letaba TVET College","Mopani South East TVET College","Sekhukhune TVET College","Vhembe TVET College","Waterberg TVET College",
    "Other"]
};

// Areas within each industry. "Other" is added to every list.
window.SPECIALISATIONS = {
  "Agriculture and agro-processing": ["Crop farming","Livestock farming","Horticulture and forestry","Food processing","Agricultural science and extension"],
  "Arts, media and entertainment": ["Music and performing arts","Visual arts and design","Film, TV and radio","Journalism and publishing","Digital content and social media","Events and entertainment"],
  "Construction and property": ["Building and contracting","Architecture","Quantity surveying","Town planning","Property and real estate","Artisan trades"],
  "Education and training": ["Early childhood development","Primary school","High school","TVET and university","Skills training and facilitation","Education administration"],
  "Energy and utilities": ["Electricity","Renewable energy","Water and sanitation","Oil and gas","Waste management"],
  "Engineering": ["Civil","Electrical","Mechanical","Chemical","Industrial","Mining","Electronic and computer","Metallurgical","Agricultural","Environmental"],
  "Financial services and accounting": ["Accounting","Auditing","Banking","Insurance","Investments","Bookkeeping and payroll"],
  "Government and public service": ["National government","Provincial government","Public administration","Police, defence and emergency services","State-owned entities"],
  "Health and social services": ["Medicine","Nursing","Pharmacy","Allied health","Emergency medical care","Environmental health","Social work","Psychology and counselling"],
  "Information technology": ["Software development","Networking and infrastructure","Cybersecurity","Data and analytics","IT support","Web and UX design"],
  "Legal": ["Attorney","Advocate","Candidate legal practitioner","Paralegal","Corporate legal and compliance"],
  "Legislature": ["National Assembly","National Council of Provinces","Provincial Legislature","Legislature administration and support","Committee research and support"],
  "Local government": ["District municipality","Local municipality","Metropolitan municipality","Ward committee","Traditional authority"],
  "Manufacturing": ["Food and beverages","Automotive","Textiles and clothing","Chemicals and plastics","Metals and machinery","Electronics"],
  "Mining": ["Mine operations","Geology","Surveying","Metallurgy and processing","Health, safety and environment"],
  "Non-profit and community work": ["Youth development","Community development","NGO administration","Faith-based organisation","Charity and fundraising"],
  "Parliamentarian": ["Member of the National Assembly","Member of the National Council of Provinces","Member of a Provincial Legislature"],
  "Retail and wholesale": ["Sales","Store management","Merchandising","Buying and procurement","Informal trading"],
  "Tourism and hospitality": ["Accommodation","Food and catering","Travel and tour guiding","Events","Conservation and attractions"],
  "Transport and logistics": ["Road transport","Rail","Aviation","Maritime","Warehousing","Supply chain management"]
};
