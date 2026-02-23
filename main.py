import json
import random
import string
from pathlib import Path


class Bank:
    database='data.json'
    data=[]
    try:
        if Path (database).exists():
            with open(database)as fs:
                data=json.loads(fs.read())
        else:
            print("no such file exist")
    except Exception as err:
        print(f"an exception occured as{err}")
    @classmethod
    def __update(cls):
        with open(cls.database,'w')as fs:
            fs.write(json.dumps(Bank.data))

    @classmethod
    def __accountgenerate(cls):
        alpha=random.choices(string.ascii_letters,k=3)
        num=random.choices(string.digits,k=3)
        spchar=random.choices("!!@#$%^&*",k=1)
        id=alpha+num+spchar
        random.shuffle(id)
        return"".join(id)


    def createaccount(self):
        info={
            "name":input("tell your name:-"),
            "age":int(input("tell your age:-")),
            "email":input("tell your email:-"),
            "pin":int(input("tell your 4 number pin:-")),
            "accountNo.":Bank.__accountgenerate(),
            "balance":0
        }
        
        if info ['age']<18 or len(str(info['pin']))!=4:
            print("sory you cannot create your account ")
        else:
            print ("account has been created successfully")
            for i in info:
                print(f"{i}:{info[i]}")
                print("please note down your account number")
                
                Bank.data.append(info)
                Bank.__update()


    def depositmoney(self):
        accnumber=input("please tell your account number")
        pin=int(input("please tell your pin as well"))


        userdata=[i for i in Bank.data if i['accountNo.']==accnumber and i['pin']==pin]

        if userdata==False:
            print("sorry no data found")
        else:
            amount=int(input("how much you want to deposit"))
            if amount>10000 or amount<=0:
                print("sorry the amount is too much you can deposit below 10000 and above")
            else:
                userdata[0]['balance']+=amount
                Bank.__update()
                print("Amount deposited successfully")
                print("Update balance:",userdata[0]['balance'])



    def withdrawmoney(self):
        accnumber=input("please tell your account number")
        pin=int(input("please tell your pin as well"))


        userdata=[i for i in Bank.data if i['accountNo.']==accnumber and i['pin']==pin]

        if userdata==False:
            print("sorry no data found")
        else:
            amount=int(input("how much you want to whithdraw"))
            if userdata[0]['balance']<amount:
                print("sorry you dont have that much money")
            else:
                userdata[0]['balance']-=amount
                Bank.__update()
                print("Amount withdrew successfully")
                print("Update balance:",userdata[0]['balance'])


    def showdetails(self):
        accnumber=input("please tell your account number:")
        pin=int(input("please tell your pin as well"))
        userdata=[i for i in Bank.data if i['accountNo.']==accnumber and i['pin']==pin]
        if not userdata:
            print("No user found.")
            return
        print("your informetion are \n\n\n")
        for key ,value in userdata[0].items():
            print(f"{key}:{value}")


    def updatedetails(self):
        accnumber = input("Enter account number: ")
        pin = int(input("Enter pin: "))

        userdata = [i for i in Bank.data if i['accountNo.'] == accnumber and i['pin'] == pin]

        if not userdata:
            print("No account found.")
            return

        user = userdata[0]

        print("You cannot change age, account number, or balance.")
        print("Press Enter to skip any field.\n")

        new_name = input("Enter new name: ")
        new_email = input("Enter new email: ")
        new_pin = input("Enter new 4-digit pin: ")

        if new_name:
            user['name'] = new_name

        if new_email:
            user['email'] = new_email

        if new_pin:
            if new_pin.isdigit() and len(new_pin) == 4:
                user['pin'] = int(new_pin)
            else:
                print("Invalid PIN.")
                return

        Bank.__update()
        print("Details updated successfully.")

    def deleteaccount(self):
        accnumber = input("Enter account number: ")
        pin = int(input("Enter pin: "))

        userdata = [i for i in Bank.data if i['accountNo.'] == accnumber and i['pin'] == pin]

        if not userdata:
            print("No account found.")
            return

        Bank.data.remove(userdata[0])
        Bank.__update()
        print("Account deleted successfully.")



user=Bank()
print("press 1 for creating an account")
print("press 2 for Depositing the money in the bank")
print("press 3 for withdrawing the money")
print("press 4 for deletils")
print("perss 5 for updating details")
print("press 6 for deleting your account")

check=int(input("tell your response:-"))
if check==1:
    user.createaccount()
if check==2:
    user.depositmoney()
if check==3:
    user.withdrawmoney()
if check==4:
    user.showdetails()
if check==5:
    user.updatedetails()
if check==6:
    user.deleteaccount()