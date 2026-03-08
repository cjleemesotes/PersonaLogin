
/*
import { MV   } from '@metaversalcorp/mvmf';
import '@metaversalcorp/mvrp';

*/
/*
const { MV   } = require ('@metaversalcorp/mvmf');
require ('@metaversalcorp/mvrp');
*/

MV.DRHIRO = MV.Library ('DRHIRO', 'Copyright 2024-2025 Metaversal Corporation. All rights reserved.', 'Metaversal Service', '0.24.0');

MV.DRHIRO.REST_BALANCE = class extends MV.MVRest.REST_OBJECT
{
   static factory ()
   {
      return new this.FACTORY
      (
         'MVRest',
         'TLBalance',

         10,

         MV.DRHIRO.REST_BALANCE.Action,

         true
      );
   }

   Map_Read (pModel)
   {

   }
}

MV.DRHIRO.REST_BALANCE.FACTORY = class extends MV.MVRest.REST_OBJECT.FACTORY
{

   Create (pClient)
   {
      return new MV.DRHIRO.REST_BALANCE (this.pReference, pClient);
   }
}

MV.DRHIRO.REST_BALANCE.Action =
{
   A2A      : new MV.MVRest.SERVICE.CLIENT.ACTION
               (
                  'api/a2a',
                  {
                    "jsonrpc":"2.0",
                    "method":"tools/list",
                    "id":"playground-1",
                    "params":
                        {
                            "mindId":"test@temporalabs.com",
                            "mindType":"DrHiroAgent",
                            "account":"main",
                            "world":"main"
                        }
                  },
                  MV.MVRest.POST_JSON
               )
};


MV.DRHIRO.BALANCE = class extends MV.MVMF.MODEL_OBJECT
{
   static factory ()
   {
      return new this.FACTORY ('TLBalance');
   }

   constructor (pReference, pSource)
   {
      super (pReference, pSource);

      this.dwMVSearchIx = pReference.dwObjectIx;
   }

   Exec (sQuery, pThis, fnComplete)
   {
      let pIAction = this.Request ('SEARCH');

      pIAction.sQuery = sQuery;

      pIAction.Send (pThis, fnComplete);
   }
}

MV.DRHIRO.BALANCE.FACTORY = class extends MV.MVMF.MODEL_OBJECT.FACTORY
{

   Reference (asArgs)
   {
      let dwMVSearchIx = Number (asArgs[0]);

      return new MV.DRHIRO.BALANCE.IREFERENCE (this.sID, dwMVSearchIx);
   }
}

MV.DRHIRO.BALANCE.IREFERENCE = class extends MV.MVMF.MODEL_OBJECT.IREFERENCE
{

   Create (pSource)
   {
      return new MV.DRHIRO.BALANCE (this, pSource);
   }
}


MV.DRHIRO.Package.BALANCE = class extends MV.MVMF.PLUGIN.PACKAGE
{
   static factory ()
   {
      return new this.FACTORY
      (
         'MVRest',
         'TLBalance',

         {
            aService  : [
                           'MVRest/MVRest',
                        ],
            aModel    : [
                           'MVMF/Session_Null',

                           'DRHIRO/TLBalance'
                        ],
            aSource   : [
                           'MVRest/MVRest:Session_Null',

                           'DRHIRO/MVRest:TLBalance'
                        ]
         }
      );
   }

}

MV.DRHIRO.Package.BALANCE.FACTORY = class extends MV.MVMF.PLUGIN.PACKAGE.FACTORY
{

   Reference (sNamespace)
   {
      return new MV.DRHIRO.Package.BALANCE.IREFERENCE (this.sID, sNamespace, this.pConfig);
   }
}

MV.DRHIRO.Package.BALANCE.IREFERENCE = class extends MV.MVMF.PLUGIN.PACKAGE.IREFERENCE
{

   Create (pParam)
   {
      return new MV.DRHIRO.Package.BALANCE (this, pParam);
   }
}


MV.DRHIRO.Install = function (pCore, pPlugin)
{
   let bResult = true;

   if (this.pRequire = pCore.Require ('MVRP_Dev'))
   {
      this.apFactory_Model =
      [
         MV.DRHIRO.BALANCE.factory()
      ];

      this.apFactory_Source =
      [
         MV.DRHIRO.REST_BALANCE.factory()
      ];

      this.apFactory_Package =
      [
        MV.DRHIRO.Package.BALANCE.factory()
      ];

      pPlugin.Factory_Models   (this.apFactory_Model);
      pPlugin.Factory_Sources  (this.apFactory_Source);
      pPlugin.Factory_Packages (this.apFactory_Package);
   }
   else bResult = false;

   return bResult;
}

MV.DRHIRO.Unstall = function (pCore, pPlugin)
{
   let n;

   if (this.pRequire)
   {
      for (n=0; n<this.apFactory_Model.length; n++)
         this.apFactory_Model[n] = this.apFactory_Model[n].destructor ();

      for (n=0; n<this.apFactory_Source.length; n++)
         this.apFactory_Source[n] = this.apFactory_Source[n].destructor ();

      for (n=0; n<this.apFactory_Package.length; n++)
         this.apFactory_Package[n] = this.apFactory_Package[n].destructor ();

      this.pRequire = pCore.Release (this.pRequire);
   }
}
